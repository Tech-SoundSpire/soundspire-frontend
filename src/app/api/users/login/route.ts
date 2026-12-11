import { connectionTestingAndHelper } from "@/utils/dbConnection";
import { User } from "@/models/User";
// import UserPreferences from "@/models/UserPreferences";
import { NextRequest, NextResponse } from "next/server";
import bcryptjs from "bcryptjs";
import jwt from "jsonwebtoken";
import Artist from "@/models/Artist";
import { isArtistUnderReview, UNDER_REVIEW_MESSAGE } from "@/utils/artistReview";
import { emailWhere } from "@/utils/emailMatch";

export async function POST(request: NextRequest) {
  try {
    await connectionTestingAndHelper();
    const reqBody = await request.json(); //getting all the parameter in the body we don't need middleware here

    //things we need
    const { email, password_hash } = reqBody; //taking what is needed

    //validation
    // console.log(reqBody); // disabled: logs the plaintext password

    //Getting the user
    const user = await User.findOne({ where: emailWhere(email) });

    //Checking if the user exists
    if (!user) {
      return NextResponse.json(
        { message: "User does not exists" },
        { status: 401 },
      );
    }
    console.log("User Exists");

    if (!user.is_verified) {
      return NextResponse.json(
        { message: "Please verify your email before logging in" },
        { status: 403 },
      );
    }

    if (!user.password_hash) {
      return NextResponse.json(
        {
          message: "Please reset your Password!!",
        },
        { status: 400 },
      );
    }

    //Checking the password. Older Google accounts stored bcrypt(email) as the hash,
    //so the email itself is never accepted as a password.
    const validPassword =
      typeof password_hash === "string" &&
      password_hash.trim().toLowerCase() !== String(user.email).toLowerCase() &&
      (await bcryptjs.compare(password_hash, user.password_hash!));

    if (!validPassword) {
      console.log("Incorrect password!");
      return NextResponse.json(
        { message: "Check your password or password is wrong!" },
        { status: 401 },
      );
    }
    console.log("password validated");

    // Banned users cannot obtain a session.
    if (user.is_banned) {
      return NextResponse.json(
        { message: "This account has been suspended." },
        { status: 403 },
      );
    }

    // Artists awaiting the manual background check cannot obtain a session.
    if (await isArtistUnderReview(user)) {
      return NextResponse.json(
        { message: UNDER_REVIEW_MESSAGE, underReview: true },
        { status: 403 },
      );
    }

    await user.update({
      last_login: new Date(),
    });

    // Check if user has preferences
    // const preferences = await UserPreferences.findOne({
    //   where: { user_id: user.user_id },
    // });

    // let redirectPath = user.is_artist ? "/artist/dashboard" : "/feed"; // Default to feed for normal user and artist dashboard for the artists
    // if (
    //   !preferences ||
    //   (preferences.genres.length === 0 &&
    //     preferences.languages.length === 0 &&
    //     preferences.favorite_artists.length === 0)
    // ) {
    //   redirectPath = "/PreferenceSelectionPage";
    // }

    // const token = jwt.sign(
    //   { id: user.user_id, email: user.email, role: user.is_artist ? "artist" : "user" },
    //   process.env.JWT_SECRET!,
    //   { expiresIn: "7d" },
    // );

    const token = jwt.sign(
      {
        id: user.user_id,
        email: user.email,
        role: user.is_artist ? "artist" : "user"
      },
      process.env.JWT_SECRET!,
      { expiresIn: "7d" }
    );
    const redirectPath = user.is_artist ? "/artist/dashboard" : "/feed";

    let artistId: string | null = null;
    if (user.is_artist) {
      let artist = await Artist.findOne({ where: { user_id: user.user_id } });
      if (!artist && user.full_name) {
        // Claim a cached Soundcharts row if name matches and it's unclaimed
        const cached = await Artist.findOne({
          where: { artist_name: user.full_name, user_id: null },
        });
        if (cached) {
          await cached.update({ user_id: user.user_id });
          artist = cached;
        }
      }
      if (artist) {
        artistId = artist.artist_id;
      }
    }

    //creating response
    const response = NextResponse.json({
      message: "Logged In Success",
      user: {
        id: user.user_id,
        name: user.full_name,
        email: user.email,
        role: user.is_artist ? "artist" : "user",
        ...(artistId ? { artist_id: artistId } : {}),
      },
      redirect: redirectPath,
    });

    response.cookies.set({
      name: "token",
      value: token,
      httpOnly: true,
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });

    if (artistId) {
      response.cookies.set({
        name: "artist_id",
        value: artistId,
        httpOnly: true,
        path: "/",
        maxAge: 7 * 24 * 60 * 60,
        sameSite: "lax",
      });
    }

    return response; //seding response and user is loggedin
  } catch (error: unknown) {
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
  }
}
