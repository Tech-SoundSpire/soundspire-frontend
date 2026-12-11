import { FaApple } from "react-icons/fa";

// Website "Continue with Apple". Hidden until the Apple Services ID is configured.
export default function AppleSignInButton() {
  if (!process.env.NEXT_PUBLIC_APPLE_WEB_CLIENT_ID) return null;
  return (
    <a
      href="/api/auth/apple"
      className="w-full mb-3 py-3 px-4 bg-black hover:bg-gray-900 text-white font-semibold rounded-lg flex items-center justify-center gap-2 transition-colors"
      style={{ borderRadius: "8px" }}
    >
      <FaApple className="w-5 h-5" />
      Continue with Apple
    </a>
  );
}
