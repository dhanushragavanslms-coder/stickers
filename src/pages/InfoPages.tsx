import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { FIREBASE_PROJECT_INFO } from '../firebase/config';

const CopyBlock: React.FC<{ title: string; code: string }> = ({ title, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="bg-white border border-[#E3E9E5] rounded-2xl overflow-hidden">
      <div className="px-4 py-2.5 border-b border-[#E3E9E5] flex items-center justify-between bg-[#F9FBFA]">
        <span className="text-xs font-semibold text-[#111B21]">{title}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#008069] hover:text-[#016B58]"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="p-4 text-xs font-mono text-[#111B21] overflow-x-auto leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
};

export const ImportGuidePage: React.FC = () => (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
    <div className="border-b border-[#E3E9E5] pb-6">
      <h1 className="font-display font-bold text-3xl text-[#111B21]">
        How to Import Stickers into WhatsApp
      </h1>
      <p className="text-sm text-[#54656F] mt-2 leading-relaxed">
        Every file downloaded from WhatsApp Stickers Hub is formatted at 512×512 pixels in WebP or PNG with transparent backgrounds.
      </p>
    </div>

    <div className="space-y-6">
      <section className="bg-white border border-[#E3E9E5] rounded-2xl p-6 space-y-3">
        <h2 className="font-display font-bold text-xl text-[#111B21]">
          Option 1: WhatsApp Web &amp; Desktop (Fastest, No Extra App)
        </h2>
        <ol className="list-decimal list-inside space-y-2 text-sm text-[#3B4A54] leading-relaxed">
          <li>Download any sticker in WebP or PNG format from this website.</li>
          <li>Open WhatsApp Web or WhatsApp Desktop and select any conversation.</li>
          <li>Click the paperclip (+) attachment button and choose <strong>New Sticker</strong>.</li>
          <li>Pick your downloaded sticker file and send it.</li>
          <li>Click the sent sticker and choose <strong>Add to Favorites</strong> to sync it to your phone.</li>
        </ol>
      </section>

      <section className="bg-white border border-[#E3E9E5] rounded-2xl p-6 space-y-3">
        <h2 className="font-display font-bold text-xl text-[#111B21]">
          Option 2: Android &amp; iPhone Pack Import
        </h2>
        <ol className="list-decimal list-inside space-y-2 text-sm text-[#3B4A54] leading-relaxed">
          <li>Tap <strong>Download Pack ZIP</strong> on the Home, All Stickers, or Sticker Details page.</li>
          <li>Extract the ZIP archive on your phone. Inside you will find 512×512 WebP files, a 96×96 <code className="font-mono text-xs bg-[#F0F4F2] px-1.5 py-0.5 rounded">tray_icon.png</code>, and <code className="font-mono text-xs bg-[#F0F4F2] px-1.5 py-0.5 rounded">contents.json</code>.</li>
          <li>Open a trusted sticker importer such as <strong>Sticker Maker</strong> (Android/iOS).</li>
          <li>Create a new pack, select <code className="font-mono text-xs bg-[#F0F4F2] px-1.5 py-0.5 rounded">tray_icon.png</code>, and add the WebP files from the folder.</li>
          <li>Tap <strong>Add to WhatsApp</strong> to install the full sticker pack inside WhatsApp.</li>
        </ol>
      </section>

      <section className="bg-white border border-[#E3E9E5] rounded-2xl p-6 space-y-2 text-sm text-[#3B4A54]">
        <h2 className="font-display font-bold text-xl text-[#111B21]">
          Why is there no direct one-tap &quot;Add to WhatsApp&quot; button on websites?
        </h2>
        <p className="leading-relaxed">
          WhatsApp only exposes native sticker pack insertion through Android Intents and iOS pasteboard APIs inside installed mobile apps—standard web browsers cannot inject sticker packs directly into WhatsApp. Providing authentic downloadable WebP/PNG files and spec-compliant ZIP packs with <code className="font-mono text-xs bg-[#F0F4F2] px-1.5 py-0.5 rounded">contents.json</code> keeps everything honest and working everywhere.
        </p>
      </section>
    </div>
  </div>
);

export const AboutPage: React.FC = () => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-5">
    <h1 className="font-display font-bold text-3xl text-[#111B21]">About WhatsApp Stickers Hub</h1>
    <p className="text-base text-[#3B4A54] leading-relaxed">
      WhatsApp Stickers Hub is a modern sticker library built for fast browsing, clean transparent previews, and instant downloads across Love, Funny, Tamil, Good Morning, Good Night, Birthday, Friendship, Festival, and Trending collections.
    </p>
    <p className="text-base text-[#3B4A54] leading-relaxed">
      All sticker records, categories, and download counts are stored in Cloud Firestore, while admin uploads are validated and protected by strict security rules.
    </p>
  </div>
);

export const ContactPage: React.FC = () => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-5">
    <h1 className="font-display font-bold text-3xl text-[#111B21]">Contact</h1>
    <p className="text-base text-[#3B4A54] leading-relaxed">
      Have a sticker request, copyright notice, or feedback about a pack? Reach out to the site administrator directly.
    </p>
    <div className="bg-white border border-[#E3E9E5] rounded-2xl p-6 text-sm text-[#3B4A54] space-y-2">
      <p>
        <strong>Email:</strong>{' '}
        <a href="mailto:dhanushragavan79@gmail.com" className="text-[#008069] font-medium hover:underline">
          dhanushragavan79@gmail.com
        </a>
      </p>
      <p>
        <strong>Response time:</strong> Usually within 1–2 business days.
      </p>
    </div>
  </div>
);

export const PrivacyPage: React.FC = () => (
  <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-5">
    <h1 className="font-display font-bold text-3xl text-[#111B21]">Privacy Policy</h1>
    <div className="space-y-4 text-sm text-[#3B4A54] leading-relaxed">
      <p>
        Public visitors can browse and download stickers without creating an account or submitting personal information.
      </p>
      <p>
        We track anonymous aggregate download counters per sticker in Cloud Firestore solely to surface popular and trending packs. No personally identifiable visitor data is sold or shared.
      </p>
      <p>
        Admin authentication uses server-verified password hashing (scrypt) and verified Google Sign-In for Firestore database access. Admin passwords are never stored in browser JavaScript or Firestore.
      </p>
    </div>
  </div>
);

export const FirebaseSetupPage: React.FC = () => (
  <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
    <div className="border-b border-[#E3E9E5] pb-6">
      <h1 className="font-display font-bold text-3xl text-[#111B21]">Firebase Setup &amp; Deployment Guide</h1>
      <p className="text-sm text-[#54656F] mt-2 leading-relaxed">
        This project is wired to Firebase Firestore, Firebase Authentication, and optional Firebase Storage. Replace the config file to connect your own project when self-hosting.
      </p>
    </div>

    <section className="bg-white border border-[#E3E9E5] rounded-2xl p-6 space-y-2 text-sm text-[#3B4A54]">
      <h2 className="font-display font-bold text-lg text-[#111B21]">Connected Firebase Project</h2>
      <p>
        <strong>Project ID:</strong> <code className="font-mono text-xs bg-[#F0F4F2] px-1.5 py-0.5 rounded">{FIREBASE_PROJECT_INFO.projectId}</code>
      </p>
      <p>
        <strong>Database ID:</strong> <code className="font-mono text-xs bg-[#F0F4F2] px-1.5 py-0.5 rounded">{FIREBASE_PROJECT_INFO.databaseId}</code>
      </p>
      <p>
        <strong>Storage Bucket:</strong> <code className="font-mono text-xs bg-[#F0F4F2] px-1.5 py-0.5 rounded">{FIREBASE_PROJECT_INFO.storageBucket}</code>
      </p>
    </section>

    <CopyBlock
      title="1. Firestore Database Structure"
      code={`/categories/{categoryId}
  name: string (1..50)
  slug: string (a-z0-9-)
  description: string (0..240)
  emoji: string (optional)
  sortOrder: number (0..1000)
  createdAt: timestamp
  updatedAt: timestamp

/stickers/{stickerId}
  name: string (1..80)
  description: string (0..500)
  categoryId: string (must exist in /categories)
  categoryName: string
  imageUrl: string (https:// or /api/uploads/...)
  storagePath: string (optional)
  format: "webp" | "png"
  fileSizeBytes: number (<= 5MB)
  width: number (64..2048)
  height: number (64..2048)
  isTrending: boolean
  isPublished: boolean
  downloadCount: int (public atomic +1 only)
  tags: string[] (max 8)
  ownerId: string (admin UID)
  createdAt: timestamp
  updatedAt: timestamp

/admins/{uid}
  role: "admin"
  createdAt: timestamp`}
    />

    <CopyBlock
      title="2. Run Locally in VS Code"
      code={`# Install dependencies
npm install

# Optional: set server-side admin passcode in .env
ADMIN_PASSWORD=your-strong-password

# Start dev server (Express + Vite on http://localhost:3000)
npm run dev

# Build production bundle
npm run build`}
    />

    <section className="bg-white border border-[#E3E9E5] rounded-2xl p-6 space-y-3 text-sm text-[#3B4A54] leading-relaxed">
      <h2 className="font-display font-bold text-lg text-[#111B21]">3. Connecting Your Own Firebase Project</h2>
      <ol className="list-decimal list-inside space-y-1.5">
        <li>Create a project in the Firebase Console and register a Web App.</li>
        <li>Paste your web app credentials into <code className="font-mono text-xs bg-[#F0F4F2] px-1.5 py-0.5 rounded">firebase-applet-config.json</code>.</li>
        <li>Enable <strong>Cloud Firestore</strong>, <strong>Google Sign-In</strong> under Authentication, and optionally <strong>Firebase Storage</strong>.</li>
        <li>Deploy <code className="font-mono text-xs bg-[#F0F4F2] px-1.5 py-0.5 rounded">firestore.rules</code> and <code className="font-mono text-xs bg-[#F0F4F2] px-1.5 py-0.5 rounded">storage.rules</code> via Firebase CLI or the console Rules tab.</li>
        <li>For GitHub Pages static deployment, build with <code className="font-mono text-xs bg-[#F0F4F2] px-1.5 py-0.5 rounded">npm run build</code> and publish <code className="font-mono text-xs bg-[#F0F4F2] px-1.5 py-0.5 rounded">dist/</code> (using Firebase Storage for uploaded images and Google Auth for admin access).</li>
      </ol>
    </section>
  </div>
);
