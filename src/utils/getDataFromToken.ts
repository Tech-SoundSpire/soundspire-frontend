import { NextRequest } from "next/server";
import jwt from "jsonwebtoken";

interface DecodedToken {
  id: string;
}

// The signed-in user's id from the verified session cookie, or undefined when the cookie is
// missing, expired or invalid. Callers answer 401 on undefined.
export const getDataFromToken = (request: NextRequest): string | undefined => {
  try {
    const token = request.cookies.get("token")?.value;
    if (!token) return undefined;
    return (jwt.verify(token, process.env.JWT_SECRET!) as DecodedToken).id;
  } catch {
    return undefined;
  }
};
