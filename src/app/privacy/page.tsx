import LegalPage from "@/components/LegalPage";

export const metadata = {
  title: "Privacy Policy",
  description: "How SoundSpire collects, uses, and protects your personal data, and the privacy rights you have.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" lastUpdated="16 November 2026" pdfUrl="https://soundspirepublicassets.s3.ap-south-1.amazonaws.com/publicDocs/soundspire-privacy-policy.pdf">
      <p><strong>Effective date:</strong> 31 July 2026</p>

      <h2>1. Who we are</h2>
      <p>This Privacy Policy explains how <strong>SoundSpire</strong>, operated by Ashish Paul (&quot;SoundSpire,&quot; &quot;we,&quot; &quot;us,&quot; &quot;our&quot;), collects, uses, shares, and protects your personal information when you use the SoundSpire mobile app, website, and related services (together, the &quot;<strong>Services</strong>&quot;).</p>
      <p>SoundSpire is a global platform where music artists build community hubs, share exclusive content with their fans, interact directly with their audience, and where fans discover, review, and engage with music. We serve artists and fans worldwide.</p>
      <p>This policy applies to everyone who uses the Services. Both fans/general users and artists.</p>
      <p><strong>Contact for privacy questions:</strong> <a href="mailto:support@soundspire.online">support@soundspire.online</a><br/><strong>Grievance / data protection contact:</strong> <a href="mailto:support@soundspire.online">support@soundspire.online</a></p>

      <h2>2. Scope</h2>
      <p>This policy covers personal data we process as a <strong>data controller / data fiduciary</strong>, that is, where we decide why and how your data is handled. It does not cover third-party websites, apps, or services that we link to, which have their own privacy policies.</p>
      <p>By using the Services, you acknowledge this Privacy Policy. Where the law requires consent (for example, for certain analytics or communications), we ask for it separately and you can withdraw it at any time.</p>

      <h2>3. Information we collect</h2>
      <h3>3.1 Information you give us</h3>
      <ul>
        <li><strong>Account information:</strong> name or display name, email address, and password. Passwords are stored only as a salted hash (bcrypt); we never store your password in plain text. If you sign up using Google, we receive basic profile information (name, email, profile photo) from Google.</li>
        <li><strong>Profile information:</strong> username, profile photo, bio, links, date of birth, gender, phone number, city and country, and (for artists) artist name, genre, and other details you choose to add.</li>
        <li><strong>Content you create:</strong> reviews, ratings, posts, comments, community messages, fan art, and any files or media you upload.</li>
        <li><strong>Communications:</strong> messages you send us (support requests, feedback, survey responses).</li>
      </ul>
      <h3>3.2 Information we collect automatically</h3>
      <ul>
        <li><strong>Usage data:</strong> pages/screens viewed, features used, actions taken, and interaction timestamps.</li>
        <li><strong>Device and technical data:</strong> device model, operating system and version, app version, language, time zone, IP address, and general (approximate) location derived from IP.</li>
        <li><strong>Diagnostics:</strong> crash logs and performance data.</li>
        <li><strong>Push notification token</strong> (if you enable notifications).</li>
        <li><strong>Cookies and similar technologies</strong> on our website; <strong>mobile identifiers</strong> in our app (see Section 8). Your login session is maintained with a secure cookie.</li>
      </ul>
      <h3>3.3 Information from third parties</h3>
      <ul>
        <li><strong>Sign-in provider</strong> (Google) when you use it to log in.</li>
        <li><strong>Infrastructure and analytics providers</strong> that help us run and understand the Services.</li>
      </ul>
      <p>We do <strong>not</strong> knowingly collect government IDs, financial account numbers, or payment card details through the Services.</p>

      <h2>4. How we use your information</h2>
      <p>We use personal data to:</p>
      <ul>
        <li>create and manage your account and profile;</li>
        <li>operate core features. Community hubs, exclusive content, community interaction, and music discovery/reviews;</li>
        <li>display your content and profile to other users as intended by the feature you use;</li>
        <li>personalize your experience and recommendations;</li>
        <li>communicate with you about the Services (service messages, and, with your consent where required, updates or newsletters);</li>
        <li>keep the Services safe: prevent fraud, abuse, spam, and violations of our terms; moderate content, and act on reports and blocks;</li>
        <li>analyze and improve the Services;</li>
        <li>comply with legal obligations and enforce our terms.</li>
      </ul>

      <h2>5. Legal bases for processing (EEA / UK users)</h2>
      <p>Where the EU/UK GDPR applies, we rely on:</p>
      <ul>
        <li><strong>Contract</strong> - to provide the Services you sign up for;</li>
        <li><strong>Consent</strong> - for optional analytics, marketing communications, and non-essential cookies (withdrawable anytime);</li>
        <li><strong>Legitimate interests</strong> - to secure, maintain, and improve the Services, where not overridden by your rights;</li>
        <li><strong>Legal obligation</strong> - where we must process data to comply with the law.</li>
      </ul>

      <h2>6. How we share information</h2>
      <p>We do <strong>not</strong> sell your personal information. We share it only:</p>
      <ul>
        <li><strong>With service providers</strong> who process data on our behalf under contract, for example: <strong>Amazon Web Services (AWS)</strong> for storage, media delivery, and hosting; <strong>Supabase</strong> for our database and realtime messaging; <strong>Google</strong> for sign-in and, if you accept analytics cookies, <strong>Google Analytics</strong> to understand how our website is used; and email vendors we use. These providers process data only to run the Services.</li>
        <li><strong>With other users</strong>, to the extent your profile, reviews, posts, and community activity are meant to be visible within the Services.</li>
        <li><strong>For legal reasons</strong>, to comply with applicable law, respond to lawful requests, or protect the rights, safety, and property of SoundSpire, our users, or the public.</li>
        <li><strong>In a business transfer</strong>, if we are involved in a merger, acquisition, financing, or sale of assets, subject to this policy.</li>
      </ul>

      <h2>7. International data transfers</h2>
      <p>SoundSpire serves a global audience, and our providers may store and process data in countries other than yours. Where we transfer data internationally, we rely on appropriate safeguards (such as Standard Contractual Clauses) where required by law.</p>

      <h2>8. Cookies and similar technologies</h2>
      <p>On our website we use cookies and similar technologies for essential functionality (including keeping you signed in), to remember preferences, and with your consent where required for analytics. In our mobile app we use device identifiers for similar purposes.</p>
      <p>For analytics we use <strong>Google Analytics 4</strong> on our website to measure visits, where visitors come from, and key actions such as signing up or joining a community. It is off by default: analytics cookies are set only after you choose &quot;Accept all&quot; in our cookie banner; if you choose &quot;Essential only&quot;, only cookieless, non-identifying signals are sent. Essential cookies (keeping you signed in and remembering your settings and cookie choice) are always used because the website cannot work without them. We do not use advertising cookies. Google&apos;s use of this data is described in its <a href="https://policies.google.com/privacy">Privacy Policy</a>.</p>
      <p>You can control cookies through your browser settings and control app-level tracking through your device settings. Disabling some of these may affect functionality.</p>

      <h2>9. Data retention</h2>
      <p>We keep personal data for as long as your account is active and as needed to provide the Services, then delete or anonymize it, except where we must retain it to meet legal obligations, resolve disputes, or enforce our agreements. Content you post in communities may remain visible to others until you or we remove it.</p>

      <h2>10. Security</h2>
      <p>We use reasonable technical and organizational measures, including access controls and encryption in transit, to protect personal data. Passwords are stored only as salted hashes. No method of transmission or storage is completely secure, and we cannot guarantee absolute security.</p>

      <h2>11. Your rights and choices</h2>
      <p>Depending on where you live, you may have the right to:</p>
      <ul>
        <li><strong>access</strong> the personal data we hold about you;</li>
        <li><strong>correct</strong> inaccurate data;</li>
        <li><strong>delete</strong> your data (see Section 12);</li>
        <li><strong>withdraw consent</strong> where processing is based on consent;</li>
        <li><strong>object to</strong> or <strong>restrict</strong> certain processing;</li>
        <li><strong>data portability</strong>;</li>
        <li><strong>opt out</strong> of marketing communications at any time.</li>
      </ul>
      <p>To exercise these rights, contact <a href="mailto:support@soundspire.online">support@soundspire.online</a>. We will respond within the timeframe required by applicable law. You may also lodge a complaint with your local data protection authority. <strong>EEA/UK, California, and India-specific rights</strong> are detailed in Section 15.</p>

      <h2>12. Deleting your account and data</h2>
      <p>You can delete your SoundSpire account and associated personal data at any time by:</p>
      <ul>
        <li>using the <strong>Delete Account</strong> option in your profile settings; <strong>or</strong></li>
        <li>submitting a request at <a href="/delete-account">https://soundspire.online/delete-account</a> or emailing <a href="mailto:support@soundspire.online">support@soundspire.online</a>.</li>
      </ul>
      <p>When you delete your account, we delete or anonymize your associated personal data, except data we are legally required to retain. Some content you shared publicly or in communities may need to be removed separately, and backups are purged on a rolling cycle.</p>

      <h2>13. Children</h2>
      <p>The Services are <strong>not intended for children under 13</strong>, and we do not knowingly collect personal data from them. If you are between <strong>13 and 17</strong>, you may use the Services only with the involvement and consent of a parent or legal guardian.</p>
      <p>Note on India: under India&apos;s DPDP framework, anyone under 18 is treated as a &quot;child&quot; and processing their data generally requires verifiable parental consent. We will provide a parental-consent mechanism for under-18 users in India before that requirement is enforced.</p>
      <p>If you believe a child has provided us data, contact <a href="mailto:support@soundspire.online">support@soundspire.online</a> and we will delete it.</p>

      <h2>14. Third-party links and content</h2>
      <p>The Services may contain links to, or content from, third parties (for example, artist links or embedded media). We are not responsible for their privacy practices. Review their policies before sharing data with them.</p>

      <h2>15. Region-specific disclosures</h2>
      <p><strong>EEA / UK (GDPR):</strong> You have the rights in Section 11, may withdraw consent at any time, and may complain to your supervisory authority. Legal bases are in Section 5.</p>
      <p><strong>California (CCPA/CPRA):</strong> You have the right to know, delete, correct, and opt out of &quot;sale&quot; or &quot;sharing&quot; of personal information (we do not sell or share it as those terms are defined), and not to be discriminated against for exercising these rights. Submit requests to <a href="mailto:support@soundspire.online">support@soundspire.online</a>.</p>
      <p><strong>India (DPDP Act, 2023 &amp; DPDP Rules, 2025):</strong> You may access, correct, update, and erase your personal data, nominate another person to exercise your rights, and raise grievances. Our designated contact for data-protection queries and grievances is listed in Section 1. We process personal data based on your consent or other lawful grounds and will honour consent withdrawal.</p>

      <h2>16. Changes to this policy</h2>
      <p>We may update this Privacy Policy from time to time. We will post the updated version with a new &quot;Last updated&quot; date and, for material changes, provide additional notice where required. Continued use of the Services after an update means you accept the revised policy.</p>

      <h2>17. Contact us</h2>
      <p>Privacy: <a href="mailto:support@soundspire.online">support@soundspire.online</a><br/>Grievance / data protection contact: <a href="mailto:support@soundspire.online">support@soundspire.online</a></p>
    </LegalPage>
  );
}
