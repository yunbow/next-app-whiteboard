import type { Translations } from "./ja";

export const en: Translations = {
  // Metadata (for SEO)
  metadata: {
    siteTitle: "Whiteboard - Real-time Collaborative Whiteboard",
    siteDescription: "Online whiteboard for real-time collaboration",
  },

  // Common
  common: {
    search: "Search...",
    login: "Login",
    logout: "Logout",
    register: "Sign Up",
    cancel: "Cancel",
    or: "or",
    view: "View",
    nameNotSet: "No Name",
    getStarted: "Get Started",
    submitting: "Submitting...",
    loading: "Loading...",
    appName: "Whiteboard",
    sortBy: "Sort by",
    latest: "Latest",
    oldest: "Oldest",
  },

  // Board
  board: {
    allVisibility: "All",
    public: "Public",
    private: "Private",
    name: "Name",
    recentlyUpdated: "Recently updated",
  },

  // Theme
  theme: {
    light: "Light",
    dark: "Dark",
    system: "System",
  },

  // Language
  language: {
    ja: "日本語",
    en: "English",
  },

  // Navigation
  nav: {
    dashboard: "Dashboard",
    search: "Search",
    boards: "Boards",
    profile: "Profile",
    settings: "Settings",
  },

  // Sidebar
  sidebar: {
    collapse: "Collapse sidebar",
    expand: "Expand sidebar",
    logout: "Logout",
    logoutConfirm: "Logout?",
    logoutDescription: "You will need to log in again after logging out.",
  },

  // Accessibility
  accessibility: {
    showPassword: "Show password",
    hidePassword: "Hide password",
    switchLanguage: "Switch language",
    switchTheme: "Switch theme",
    required: "Required",
    homeLink: "Back to home",
    headerNavigation: "Header navigation",
    footerNavigation: "Footer navigation",
    skipToContent: "Skip to main content",
    userMenu: "User menu",
    selectLanguage: "Select language",
    selectTheme: "Select theme",
    selectFontSize: "Select font size",
    selectColorVision: "Select color vision support",
  },

  // Footer
  footer: {
    terms: "Terms of Service",
    privacy: "Privacy Policy",
    cookies: "Cookie Policy",
    about: "About",
    copyright: "© 2026 Whiteboard. All rights reserved.",
  },

  // Login
  login: {
    title: "Login",
    description: "Sign in to your account",
    email: "Email",
    emailPlaceholder: "email@example.com",
    password: "Password",
    submit: "Login",
    submitting: "Logging in...",
    noAccount: "Don't have an account?",
    invalidCredentials: "Invalid email or password",
    failed: "Login failed",
    continueWithGoogle: "Continue with Google",
    continueWithGithub: "Continue with GitHub",
  },

  // Registration
  registration: {
    success: "Registration complete. Please log in.",
    failed: "Registration failed",
    displayNamePlaceholder: "Display name",
    confirmPasswordPlaceholder: "Re-enter password",
    submitting: "Registering...",
    complete: "Complete registration",
    sendEmail: "Send registration email",
    sending: "Sending...",
    title: "Sign Up",
    description: "Enter your email to get started",
    emailSent: "Verification email sent",
    emailSentDescription: "Click the link in the email to complete your registration.",
    devPreview: "Development: Email preview",
    devTo: "To",
    devSubject: "Subject",
    devBody: "Body",
    devBodyText: "Thank you for registering with Whiteboard. Click the link below to complete your registration.",
    devLinkValid: "This link is valid for 24 hours.",
    backToLogin: "Back to login",
    alreadyHaveAccount: "Already have an account?",
    termsAgree: "By creating an account, you agree to the {terms} and {privacy} (including {cookie}).",
    termsAgreePrefix: "By creating an account, you agree to the ",
    termsConnector: " and ",
    termsIncludingCookie: " (including {cookie})",
    termsAgreeSuffix: ".",
    termsLink: "Terms of Service",
    privacyLink: "Privacy Policy",
    cookieLink: "Cookie use",
    accountSetup: "Account Setup",
    completeWith: "Complete registration with {email}.",
    setNameAndPassword: "Set your name and password.",
    nameLabel: "Name",
    passwordLabel: "Password",
    passwordHint: "At least 8 characters, including letters and numbers",
    confirmPasswordLabel: "Confirm Password",
  },

  // Settings
  settings: {
    title: "Settings",
    appearance: "Appearance",
    appearanceDescription: "Language and theme settings",
    language: "Language",
    languageDescription: "Select display language",
    theme: "Theme",
    themeDescription: "Light / Dark / System",
    fontSize: "Font Size",
    fontSizeDescription: "Adjust the size of text",
    fontSizeSmall: "Small",
    fontSizeMedium: "Medium",
    fontSizeLarge: "Large",
    colorVision: "Visual Support",
    colorVisionDescription: "Adjust display for color vision characteristics",
    colorVisionNormal: "Normal",
    colorVisionProtanopia: "Protanopia (Red)",
    colorVisionDeuteranopia: "Deuteranopia (Green)",
    colorVisionTritanopia: "Tritanopia (Blue)",
    account: "Account",
    accountDescription: "View email and basic account information",
  },

  // Profile
  profile: {
    editProfile: "Edit Profile",
    editTitle: "Edit Profile",
    nameLabel: "Display Name",
    namePlaceholder: "Enter your display name",
    userIdLabel: "User ID",
    userIdPlaceholder: "Alphanumeric, hyphens, underscores",
    userIdHelp: "3-30 characters, alphanumeric, hyphens, and underscores",
    email: "Email",
    userId: "User ID",
    registeredAt: "Joined: ",
    imageHelp: "Click to upload an image (JPEG, PNG, GIF, WebP / max 5MB)",
    imageUpdated: "Profile image updated",
    updated: "Profile updated",
    saving: "Saving...",
    save: "Save",
    follow: "Follow",
    unfollow: "Unfollow",
    followers: "Followers",
    following: "Following",
  },

  // Account
  account: {
    title: "Account Information",
    basicInfo: "Basic Information",
    basicInfoDescription: "Your account's basic information",
    email: "Email",
    userId: "User ID",
    name: "Name",
    editProfile: "Edit Profile",
  },

  // Home
  home: {
    welcome: "Welcome back, {name}",
    subtitle: "Create boards and share your ideas",
    ownedBoards: "Owned",
    sharedBoards: "Shared",
    totalBoards: "Total",
    createBoard: "New Board",
    viewAllBoards: "All Boards",
    recentBoards: "Recent Boards",
    noBoards: "No boards yet",
    createFirst: "Create your first board",
    members: "members",
  },

  about: {
    title: "About the Creator",
    authorName: "yunbow",
    serviceTitle: "About This Service",
    serviceDescription: "This service is an online whiteboard application created for personal learning purposes. It is developed using modern technology stacks such as Next.js, TypeScript, Prisma, and NextAuth.",
  },

  // Landing Page
  landing: {
    hero: {
      badge: "Real-time collaborative whiteboard",
      title: "Share Your Ideas",
      subtitle: "Real-time collaborative online whiteboard. Perfect for team brainstorming and project planning.",
      cta: "Get started for free",
      ctaLogin: "Login",
    },
    features: {
      title: "What you can do with Whiteboard",
      drawing: {
        title: "Draw Freely",
        description: "Express yourself with shapes, text, and freehand drawing",
      },
      collaboration: {
        title: "Collaborate",
        description: "Work together with your team in real-time",
      },
      fast: {
        title: "Fast Sync",
        description: "Changes are instantly reflected for everyone",
      },
    },
    cta: {
      title: "Get Started Now",
      button: "Get started for free",
    },
    details: {
      comments: {
        title: "Comments and reactions",
        description: "Keep conversations attached to the right spot on the board.",
      },
      cursors: {
        title: "Multi-cursor presence",
        description: "See where collaborators are focused without interrupting flow.",
      },
      permissions: {
        title: "Role-based access",
        description: "Manage owners, editors, and viewers for each board.",
      },
    },
  },

  // Error States
  error: {
    title: "Something went wrong",
    description: "An error occurred while loading the page. Please try again later.",
    retry: "Try again",
    home: "Go home",
    notFound: "Page not found",
    notFoundDescription: "The page you are looking for does not exist or may have been moved.",
  },

  // Toast Messages
  messages: {
    loggedIn: "Logged in successfully",
    loginFailed: "Login failed",
    registrationComplete: "Registration complete. Please log in.",
  },

  // Cookie Consent
  cookieConsent: {
    message: "We use cookies to improve our service. By clicking 'Accept', you agree to our use of cookies.",
    accept: "Accept",
    decline: "Decline",
  },
};
