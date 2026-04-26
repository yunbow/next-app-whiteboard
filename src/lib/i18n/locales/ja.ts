export type Translations = {
  metadata: {
    siteTitle: string;
    siteDescription: string;
  };
  common: {
    search: string;
    login: string;
    logout: string;
    register: string;
    cancel: string;
    or: string;
    view: string;
    nameNotSet: string;
    getStarted: string;
    submitting: string;
    loading: string;
    appName: string;
    sortBy: string;
    latest: string;
    oldest: string;
  };
  board: {
    allVisibility: string;
    public: string;
    private: string;
    name: string;
    recentlyUpdated: string;
  };
  theme: {
    light: string;
    dark: string;
    system: string;
  };
  language: {
    ja: string;
    en: string;
  };
  nav: {
    dashboard: string;
    search: string;
    boards: string;
    profile: string;
    settings: string;
  };
  sidebar: {
    collapse: string;
    expand: string;
    logout: string;
    logoutConfirm: string;
    logoutDescription: string;
  };
  accessibility: {
    showPassword: string;
    hidePassword: string;
    switchLanguage: string;
    switchTheme: string;
    required: string;
    homeLink: string;
    headerNavigation: string;
    footerNavigation: string;
    skipToContent: string;
    userMenu: string;
    selectLanguage: string;
    selectTheme: string;
    selectFontSize: string;
    selectColorVision: string;
  };
  footer: {
    terms: string;
    privacy: string;
    cookies: string;
    about: string;
    copyright: string;
  };
  login: {
    title: string;
    description: string;
    email: string;
    emailPlaceholder: string;
    password: string;
    submit: string;
    submitting: string;
    noAccount: string;
    invalidCredentials: string;
    failed: string;
    continueWithGoogle: string;
    continueWithGithub: string;
  };
  registration: {
    success: string;
    failed: string;
    displayNamePlaceholder: string;
    confirmPasswordPlaceholder: string;
    submitting: string;
    complete: string;
    sendEmail: string;
    sending: string;
    title: string;
    description: string;
    emailSent: string;
    emailSentDescription: string;
    devPreview: string;
    devTo: string;
    devSubject: string;
    devBody: string;
    devBodyText: string;
    devLinkValid: string;
    backToLogin: string;
    alreadyHaveAccount: string;
    termsAgree: string;
    termsAgreePrefix: string;
    termsConnector: string;
    termsIncludingCookie: string;
    termsAgreeSuffix: string;
    termsLink: string;
    privacyLink: string;
    cookieLink: string;
    accountSetup: string;
    completeWith: string;
    setNameAndPassword: string;
    nameLabel: string;
    passwordLabel: string;
    passwordHint: string;
    confirmPasswordLabel: string;
  };
  settings: {
    title: string;
    appearance: string;
    appearanceDescription: string;
    language: string;
    languageDescription: string;
    theme: string;
    themeDescription: string;
    fontSize: string;
    fontSizeDescription: string;
    fontSizeSmall: string;
    fontSizeMedium: string;
    fontSizeLarge: string;
    colorVision: string;
    colorVisionDescription: string;
    colorVisionNormal: string;
    colorVisionProtanopia: string;
    colorVisionDeuteranopia: string;
    colorVisionTritanopia: string;
    account: string;
    accountDescription: string;
  };
  profile: {
    editProfile: string;
    editTitle: string;
    nameLabel: string;
    namePlaceholder: string;
    userIdLabel: string;
    userIdPlaceholder: string;
    userIdHelp: string;
    email: string;
    userId: string;
    registeredAt: string;
    imageHelp: string;
    imageUpdated: string;
    updated: string;
    saving: string;
    save: string;
    follow: string;
    unfollow: string;
    followers: string;
    following: string;
  };
  account: {
    title: string;
    basicInfo: string;
    basicInfoDescription: string;
    email: string;
    userId: string;
    name: string;
    editProfile: string;
  };
  home: {
    welcome: string;
    subtitle: string;
    ownedBoards: string;
    sharedBoards: string;
    totalBoards: string;
    createBoard: string;
    viewAllBoards: string;
    recentBoards: string;
    noBoards: string;
    createFirst: string;
    members: string;
  };
  about: {
    title: string;
    authorName: string;
    serviceTitle: string;
    serviceDescription: string;
  };
  landing: {
    hero: {
      badge: string;
      title: string;
      subtitle: string;
      cta: string;
      ctaLogin: string;
    };
    features: {
      title: string;
      drawing: {
        title: string;
        description: string;
      };
      collaboration: {
        title: string;
        description: string;
      };
      fast: {
        title: string;
        description: string;
      };
    };
    cta: {
      title: string;
      button: string;
    };
    details: {
      comments: {
        title: string;
        description: string;
      };
      cursors: {
        title: string;
        description: string;
      };
      permissions: {
        title: string;
        description: string;
      };
    };
  };
  error: {
    title: string;
    description: string;
    retry: string;
    home: string;
    notFound: string;
    notFoundDescription: string;
  };
  messages: {
    loggedIn: string;
    loginFailed: string;
    registrationComplete: string;
  };
  cookieConsent: {
    message: string;
    accept: string;
    decline: string;
  };
};

export const ja: Translations = {
  // Metadata (for SEO)
  metadata: {
    siteTitle: "Whiteboard - リアルタイム共同ホワイトボード",
    siteDescription: "リアルタイムで共同作業できるオンラインホワイトボード",
  },

  // Common
  common: {
    search: "検索...",
    login: "ログイン",
    logout: "ログアウト",
    register: "新規登録",
    cancel: "キャンセル",
    or: "または",
    view: "見る",
    nameNotSet: "名前未設定",
    getStarted: "始める",
    submitting: "送信中...",
    loading: "読み込み中...",
    appName: "Whiteboard",
    sortBy: "並び替え",
    latest: "新しい順",
    oldest: "古い順",
  },

  // Board
  board: {
    allVisibility: "すべて",
    public: "公開",
    private: "非公開",
    name: "名前順",
    recentlyUpdated: "最近更新",
  },

  // Theme
  theme: {
    light: "ライト",
    dark: "ダーク",
    system: "システム",
  },

  // Language
  language: {
    ja: "日本語",
    en: "English",
  },

  // Navigation
  nav: {
    dashboard: "ダッシュボード",
    search: "検索",
    boards: "ボード",
    profile: "プロフィール",
    settings: "設定",
  },

  // Sidebar
  sidebar: {
    collapse: "サイドバーを閉じる",
    expand: "サイドバーを開く",
    logout: "ログアウト",
    logoutConfirm: "ログアウトしますか？",
    logoutDescription: "ログアウトすると、再度ログインが必要になります。",
  },

  // Accessibility
  accessibility: {
    showPassword: "パスワードを表示",
    hidePassword: "パスワードを隠す",
    switchLanguage: "言語を切り替え",
    switchTheme: "テーマを切り替え",
    required: "必須",
    homeLink: "ホームへ戻る",
    headerNavigation: "ヘッダーナビゲーション",
    footerNavigation: "フッターナビゲーション",
    skipToContent: "メインコンテンツへスキップ",
    userMenu: "ユーザーメニュー",
    selectLanguage: "言語を選択",
    selectTheme: "テーマを選択",
    selectFontSize: "フォントサイズを選択",
    selectColorVision: "色覚サポートを選択",
  },

  // Footer
  footer: {
    terms: "利用規約",
    privacy: "プライバシーポリシー",
    cookies: "Cookieポリシー",
    about: "作成者",
    copyright: "© 2026 Whiteboard. All rights reserved.",
  },

  // Login
  login: {
    title: "ログイン",
    description: "アカウントにログインしてください",
    email: "メールアドレス",
    emailPlaceholder: "email@example.com",
    password: "パスワード",
    submit: "ログイン",
    submitting: "ログイン中...",
    noAccount: "アカウントをお持ちでないですか？",
    invalidCredentials: "メールアドレスまたはパスワードが正しくありません",
    failed: "ログインに失敗しました",
    continueWithGoogle: "Google でログイン",
    continueWithGithub: "GitHub でログイン",
  },

  // Registration
  registration: {
    success: "登録が完了しました。ログインしてください。",
    failed: "登録に失敗しました",
    displayNamePlaceholder: "表示名",
    confirmPasswordPlaceholder: "パスワードを再入力",
    submitting: "登録中...",
    complete: "登録を完了する",
    sendEmail: "登録メールを送信",
    sending: "送信中...",
    title: "新規登録",
    description: "メールアドレスを入力して登録を開始",
    emailSent: "確認メールを送信しました",
    emailSentDescription: "メールに記載されたリンクをクリックして、登録を完了してください。",
    devPreview: "開発環境: メールプレビュー",
    devTo: "宛先",
    devSubject: "件名",
    devBody: "本文",
    devBodyText: "Whiteboardへのご登録ありがとうございます。以下のリンクをクリックして、登録を完了してください。",
    devLinkValid: "このリンクは24時間有効です。",
    backToLogin: "ログインページへ戻る",
    alreadyHaveAccount: "既にアカウントをお持ちですか？",
    termsAgree: "アカウントを登録することにより、{terms}と{privacy}（{cookie}を含む）に同意したとみなされます。",
    termsAgreePrefix: "アカウントを登録することにより、",
    termsConnector: "と",
    termsIncludingCookie: "（{cookie}を含む）",
    termsAgreeSuffix: "に同意したとみなされます。",
    termsLink: "利用規約",
    privacyLink: "プライバシーポリシー",
    cookieLink: "Cookieの使用",
    accountSetup: "アカウント設定",
    completeWith: "{email} で登録を完了します。",
    setNameAndPassword: "名前とパスワードを設定してください。",
    nameLabel: "名前",
    passwordLabel: "パスワード",
    passwordHint: "8文字以上、英字と数字を含む",
    confirmPasswordLabel: "パスワード（確認）",
  },

  // Settings
  settings: {
    title: "設定",
    appearance: "外観",
    appearanceDescription: "言語とテーマの設定",
    language: "言語",
    languageDescription: "表示言語を選択",
    theme: "テーマ",
    themeDescription: "ライト/ダーク/システム設定",
    fontSize: "フォントサイズ",
    fontSizeDescription: "テキストの大きさを調整します",
    fontSizeSmall: "小",
    fontSizeMedium: "中",
    fontSizeLarge: "大",
    colorVision: "視覚サポート",
    colorVisionDescription: "色覚特性に応じた表示に調整します",
    colorVisionNormal: "通常",
    colorVisionProtanopia: "1型色覚（赤）",
    colorVisionDeuteranopia: "2型色覚（緑）",
    colorVisionTritanopia: "3型色覚（青）",
    account: "アカウント情報",
    accountDescription: "メールアドレスなどの基本情報を確認",
  },

  // Profile
  profile: {
    editProfile: "プロフィールを編集",
    editTitle: "プロフィール編集",
    nameLabel: "ユーザー名",
    namePlaceholder: "表示名を入力",
    userIdLabel: "ユーザーID",
    userIdPlaceholder: "英数字、ハイフン、アンダースコア",
    userIdHelp: "3〜30文字の英数字、ハイフン、アンダースコアが使用できます",
    email: "メールアドレス",
    userId: "ユーザーID",
    registeredAt: "登録日: ",
    imageHelp: "クリックして画像をアップロード（JPEG, PNG, GIF, WebP / 5MB以下）",
    imageUpdated: "プロフィール画像を更新しました",
    updated: "プロフィールを更新しました",
    saving: "保存中...",
    save: "保存",
    follow: "フォロー",
    unfollow: "フォロー解除",
    followers: "フォロワー",
    following: "フォロー中",
  },

  // Account
  account: {
    title: "アカウント情報",
    basicInfo: "基本情報",
    basicInfoDescription: "アカウントの基本情報",
    email: "メールアドレス",
    userId: "ユーザーID",
    name: "名前",
    editProfile: "プロフィールを編集",
  },

  // Home
  home: {
    welcome: "おかえりなさい、{name}さん",
    subtitle: "ボードを作成して、アイデアを共有しましょう",
    ownedBoards: "作成したボード",
    sharedBoards: "共有されたボード",
    totalBoards: "合計",
    createBoard: "新規ボード作成",
    viewAllBoards: "すべてのボード",
    recentBoards: "最近のボード",
    noBoards: "まだボードがありません",
    createFirst: "最初のボードを作成する",
    members: "人",
  },

  about: {
    title: "作成者について",
    authorName: "ゆんぼう | yunbow",
    serviceTitle: "このサービスについて",
    serviceDescription: "このサービスは、個人の学習目的で作成されたオンラインホワイトボードアプリケーションです。Next.js、TypeScript、Prisma、NextAuthなどのモダンな技術スタックを使用して開発されています。",
  },

  // Landing Page
  landing: {
    hero: {
      badge: "リアルタイム共同ホワイトボード",
      title: "アイデアを共有しよう",
      subtitle: "リアルタイムで共同作業できるオンラインホワイトボード。チームでのブレインストーミングやプロジェクト計画に最適。",
      cta: "無料で始める",
      ctaLogin: "ログイン",
    },
    features: {
      title: "Whiteboardでできること",
      drawing: {
        title: "自由に描画",
        description: "図形、テキスト、手書きで自由に表現",
      },
      collaboration: {
        title: "共同作業",
        description: "チームメンバーとリアルタイムで一緒に作業",
      },
      fast: {
        title: "高速同期",
        description: "変更が即座に全員に反映される",
      },
    },
    cta: {
      title: "今すぐ始めましょう",
      button: "無料で始める",
    },
    details: {
      comments: {
        title: "コメントと反応",
        description: "ボード上の文脈を保ったまま会話できます。",
      },
      cursors: {
        title: "マルチカーソル",
        description: "誰がどこを見ているかを自然に把握できます。",
      },
      permissions: {
        title: "権限管理",
        description: "オーナー、編集者、閲覧者をボードごとに管理できます。",
      },
    },
  },

  // Error States
  error: {
    title: "エラーが発生しました",
    description: "ページの読み込み中に問題が発生しました。しばらくしてからもう一度お試しください。",
    retry: "再試行",
    home: "ホームへ",
    notFound: "ページが見つかりません",
    notFoundDescription: "お探しのページは存在しないか、移動した可能性があります。",
  },

  // Toast Messages
  messages: {
    loggedIn: "ログインしました",
    loginFailed: "ログインに失敗しました",
    registrationComplete: "登録が完了しました。ログインしてください。",
  },

  // Cookie Consent
  cookieConsent: {
    message: "このサイトでは、サービスの向上のためにCookieを使用しています。Cookieの使用に同意いただける場合は「同意する」をクリックしてください。",
    accept: "同意する",
    decline: "拒否する",
  },
};
