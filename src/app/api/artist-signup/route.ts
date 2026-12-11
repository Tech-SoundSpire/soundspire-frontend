import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import bcryptjs from "bcryptjs";
import { cookies } from "next/headers";
import { connectionTestingAndHelper } from "@/utils/dbConnection";
import Artist from "@/models/Artist";
import { User } from "@/models";
import Social from "@/models/Social";
import { saveArtistGenres } from "@/utils/artistGenres";
import { normalizeSocialPlatform } from "@/utils/socialPlatform";
import Community from "@/models/Community";
import Forum from "@/models/Forum";
import { createArtistSlug } from "@/utils/createArtistSlug";
import { sendEmail } from "@/utils/mailer";
import { ARTIST_UNDER_REVIEW } from "@/utils/artistReview";
import { emailWhere, normalizeEmail } from "@/utils/emailMatch";

interface DecodedToken {
    id: string;
}
const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;
// Upsert the socials entered at signup (one row per platform).
async function saveArtistSocials(artistId: string, socials: unknown) {
    if (!Array.isArray(socials)) return;
    for (const s of socials) {
        if (!s?.platform) continue;
        const platform = normalizeSocialPlatform(s.platform, s.url);
        const existing = await Social.findOne({ where: { artist_id: artistId, platform } });
        if (existing) {
            await existing.update({ url: s.url ?? existing.url, external_id: s.external_id ?? existing.external_id });
        } else {
            await Social.create({ artist_id: artistId, platform, url: s.url, external_id: s.external_id ?? "" });
        }
    }
}

export async function POST(request: NextRequest) {
    try {
        await connectionTestingAndHelper();

        const body = await request.json();
        const {
            // artist fields
            artist_name,
            bio,
            profile_picture_url,
            cover_photo_url,
            third_party_platform,
            third_party_id,
            // account fields when not logged in
            username,
            email: rawEmail,
            password_hash,
            socials,
            genre_names,
            distribution_company,
        } = body;
        const email = rawEmail ? normalizeEmail(rawEmail) : rawEmail;

        if (!artist_name || !artist_name.trim()) {
            return NextResponse.json(
                { error: "Artist name is required" },
                { status: 400 },
            );
        }

        const cookieStore = await cookies();
        const existingToken = cookieStore.get("token")?.value;
        let userId: string | null = null;

        if (existingToken) {
            try {
                const decoded = jwt.verify(
                    existingToken,
                    process.env.JWT_SECRET!,
                ) as DecodedToken;
                const u = await User.findOne({
                    where: { user_id: decoded.id },
                });
                if (u) {
                    userId = u.user_id;
                    // Logged-in fan → artist upgrade: mark this account as an artist and
                    // fill in any artist-form details. This keeps the same User row (so
                    // view-as-fan stays intact) and is the ONLY legitimate path that turns
                    // an existing account into an artist.
                    await u.update({
                        is_artist: true,
                        full_name: artist_name || u.full_name,
                        mobile_number: body.phone || u.mobile_number,
                        city: body.city || u.city,
                        country: body.country || u.country,
                        bio: bio || u.bio,
                        profile_picture_url:
                            profile_picture_url || u.profile_picture_url,
                    });
                }
            } catch {}
        }

        if (!userId) {
            if (!email || !username || !password_hash) {
                return NextResponse.json(
                    {
                        error: "Email, username, and password are required for new accounts",
                    },
                    { status: 400 },
                );
            }

            let user: InstanceType<typeof User> | null = await User.findOne({
                where: emailWhere(email),
            });

            // An email maps to exactly one account. If one already exists, a fresh artist
            // signup must NOT silently reuse/overwrite it (that's what resurrected a stale
            // artist identity). The legitimate "fan becomes an artist" upgrade happens via
            // the logged-in path above (existingToken) — which keeps view-as-fan intact —
            // not here. So reject any existing email and point them to log in.
            if (user) {
                return NextResponse.json(
                    {
                        error: "Email already in use. Please log in instead.",
                        redirect: "/login",
                    },
                    { status: 400 },
                );
            }

            if (!user) {
                const existingUsername = await User.findOne({
                    where: { username, is_artist: true },
                });

                if (existingUsername) {
                    return NextResponse.json(
                        { error: "Username already taken" },
                        { status: 400 },
                    );
                }

                
                //validating password before hashing
                if (!passwordRegex.test(password_hash)) {
                    let errorMessage = "Password does not meet requirements: ";
                    const errors = [];
                    if(password_hash.length < 8) {
                        errors.push("at least 8 characters long");
                    }
                    if (!/(?=.*[a-z])/.test(password_hash)){
                        errors.push("one lowercase letter");
                    }
                    if (!/(?=.*[A-Z])/.test(password_hash)) {
                        errors.push("one uppercase letter");
                    }
                    if(!/(?=.*\d)/.test(password_hash)) {
                        errors.push("one number");
                    }
                    if(!/(?=.*[@$!%*?&#])/.test(password_hash)) {
                        errors.push("one special character (@$!%*?&#)");
                    }
                    // check for invalid characters
                    if (!/^[A-Za-z\d@$!%*?&#]+$/.test(password_hash)){
                        errors.push("Password contains invalid characters. Only letters, numbers, and @$!%*?&# are allowed.");
                    }
                    if(errors.length === 0){
                        errors.push("Password contains invalid characters. Only letters, numbers, and @$!%*?&# are allowed.");
                    }
                    errorMessage += errors.join(", ");
                    return NextResponse.json(
                        { error: errorMessage },
                        { status: 400 }
                    );
                }

                const hashed = await bcryptjs.hash(password_hash, 10);
                user = await User.create({
                    username,
                    email,
                    password_hash: hashed,
                    is_verified: false,
                    is_artist: true,
                    spotify_linked: false,
                    full_name: artist_name || null,
                    mobile_number: body.phone || null,
                    city: body.city || null,
                    country: body.country || null,
                    bio: bio || null,
                    profile_picture_url: profile_picture_url || null,
                });
            }

            if (!user) {
                return NextResponse.json(
                    { error: "User could not be created or found" },
                    { status: 500 },
                );
            }

            userId = user.user_id;

            // Send verification email instead of setting auth token
            const verificationToken = jwt.sign(
                { userId },
                process.env.JWT_SECRET!,
                { expiresIn: "20m" },
            );
            const verificationUrl = `${process.env.DOMAIN}/verifyemail?token=${verificationToken}`;
            await sendEmail({
                email,
                emailType: "VERIFY",
                link: verificationUrl,
            });
        }

        const existingArtistForUser = await Artist.findOne({
            where: { user_id: userId },
        });
        if (existingArtistForUser) {
            cookieStore.set({
                name: "artistId",
                value: existingArtistForUser.artist_id,
                httpOnly: true,
                path: "/",
                maxAge: 7 * 24 * 60 * 60,
                sameSite: "lax",
            });
            return NextResponse.json({
                message: "Artist already exists for user.",
                success: true,
                artist: existingArtistForUser,
                redirect: `/payout?artistId=${existingArtistForUser.artist_id}`,
            });
        }

        const dupByName = await Artist.findOne({ where: { artist_name } });
        if (dupByName) {
            if (!dupByName.user_id) {
                // Cached Soundcharts row — claim it for this user
                await dupByName.update({
                    user_id: userId,
                    bio: bio || dupByName.bio,
                    profile_picture_url: profile_picture_url || dupByName.profile_picture_url,
                    cover_photo_url: cover_photo_url || dupByName.cover_photo_url,
                    verification_status: ARTIST_UNDER_REVIEW,
                    distribution_company: distribution_company?.trim() || dupByName.distribution_company,
                });
                // Create community + forums (same as artist-details does for new artists)
                const communityName = body.community_name?.trim() || `${artist_name}'s Community`;
                const community = await Community.create({
                    artist_id: dupByName.artist_id,
                    name: communityName,
                    description: body.community_description?.trim() || `Welcome to ${artist_name}'s official community!`,
                    subscription_fee: 0,
                    subscription_interval: "monthly",
                });
                await Forum.create({ community_id: community.community_id, name: "All Chat", description: "Real-time chat for all subscribed members", forum_type: "all_chat" });
                await Forum.create({ community_id: community.community_id, name: "Fan Art", description: "Share your artwork with the community", forum_type: "fan_art" });
                await Forum.create({ community_id: community.community_id, name: "Suggestions", description: "Share suggestions with the artist", forum_type: "suggestions" });
                // This early return used to skip genres and socials, so claimed artists lost them.
                await saveArtistSocials(dupByName.artist_id, socials);
                await saveArtistGenres(dupByName, genre_names);

                cookieStore.set({ name: "artist_id", value: dupByName.artist_id, httpOnly: true, path: "/", maxAge: 60 * 60 * 24 * 2, sameSite: "lax" });
                return NextResponse.json({
                    message: "Artist profile claimed successfully.",
                    success: true,
                    artist: dupByName,
                    redirect: `/payout?artistId=${dupByName.artist_id}`,
                });
            }
            cookieStore.set({ name: "artist_id", value: dupByName.artist_id, httpOnly: true, path: "/", maxAge: 60 * 60 * 24 * 2, sameSite: "lax" });
            return NextResponse.json(
                { error: "Artist already exists!", artist_id: dupByName.artist_id, redirect: `/payout?artistId=${dupByName.artist_id}` },
                { status: 400 },
            );
        }
        const slug = await createArtistSlug(artist_name);
        const artist = await Artist.create({
            user_id: userId,
            artist_name,
            bio: bio || null,
            third_party_platform: third_party_platform || null,
            third_party_id: third_party_id || null,
            profile_picture_url: profile_picture_url || null,
            cover_photo_url: cover_photo_url || null,
            verification_status: ARTIST_UNDER_REVIEW,
            distribution_company: distribution_company?.trim() || null,
            featured: false,
            payout_method: null,
            slug,
        });

        await saveArtistSocials(artist.artist_id, socials);

        await saveArtistGenres(artist, genre_names);

        cookieStore.set({
            name: "artist_id",
            value: artist.artist_id,
            httpOnly: true,
            path: "/",
            maxAge: 60 * 60 * 24 * 2,
            sameSite: "lax",
        });

        return NextResponse.json({
            message: "Artist created successfully! Please verify your email to log in.",
            success: true,
            artist,
            requiresVerification: true,
            redirect: `/payout?artistId=${artist.artist_id}`,
        });
    } catch (error: unknown) {
        console.error("❌ Artist signup error:", error);
        if (error instanceof Error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }
        return NextResponse.json({ error: "Unknown error" }, { status: 500 });
    }
}
