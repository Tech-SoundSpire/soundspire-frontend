import { NextRequest, NextResponse } from 'next/server';
import models from '@/models';
import { getDataFromToken } from '@/utils/getDataFromToken';
import { isBanned } from '@/utils/moderation';
import { filterText } from '@/utils/contentFilter';

export async function POST(request:NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id: parent_comment_id } = await context.params;
  try {
    // The author is the signed-in user, never a user_id from the body.
    let user_id: string | undefined;
    try { user_id = getDataFromToken(request); } catch { user_id = undefined; }
    if (!user_id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (await isBanned(user_id)) return NextResponse.json({ error: 'This account has been suspended.' }, { status: 403 });
    const { content: raw } = await request.json();
    if (typeof raw !== 'string' || !raw.trim()) return NextResponse.json({ error: 'Content is required' }, { status: 400 });
    const content = filterText(raw);
    const reply = await models.Comment.create({
      parent_comment_id,
      user_id,
      content,
      created_at: new Date(),
      updated_at: new Date(),
    });
    
    // Fetch the reply with user information
    const detailedReply = await reply.reload({
      include: [
        {
          model: models.User,
          as: 'user',
          attributes: ['username', 'profile_picture_url', 'full_name'],
          required: false,
        }
      ]
    });
    
    return NextResponse.json(detailedReply.get({ plain: true }));
  } catch (error) {
    return NextResponse.json({ error: 'Failed to add reply' }, { status: 500 });
  }
} 