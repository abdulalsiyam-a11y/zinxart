import { LanguageCode } from './catalog';

export interface UiStrings {
  uploadApkNav: string;
  requestNav: string;
  adminBtn: string;
  adminPanelBtn: string;
  requestShortBtn: string;
  apkPackagesTitle: string;
  promptLibraryTitle: string;
  apksLabel: string;
  promptsLabel: string;
  showingLabel: string;
  itemSingular: string;
  itemPlural: string;
  searchApkPlaceholder: string;
  searchPromptPlaceholder: string;
  allFolders: string;
  noApkTitle: string;
  noPromptTitle: string;
  noMatchingApkTitle: string;
  noMatchingPromptTitle: string;
  noApkDesc: string;
  noPromptDesc: string;
  noMatchDesc: string;
  clearFilters: string;
  openAdminPanel: string;
  requestPromptOrApk: string;
  whatsInside: string;
  showAll: string;
  showLess: string;
  appDetails: string;
  copyLink: string;
  copied: string;
  download: string;
  preview: string;
  copy: string;
  copyPrompt: string;
  premiumWhatsappApk: string;
  premiumWhatsappPrompt: string;
  premiumBadge: string;
  draftBadge: string;
  pinnedBadge: string;
  downloadsUnit: string;
  copiesUnit: string;
  likeLabel: string;
  uploadTitleCompact: string;
  uploadTitleFull: string;
  uploadDescPrefix: string;
  uploadDescSuffix: string;
  setAppDetails: string;
  hideDetailsForm: string;
  chooseApkFiles: string;
  categoryLabel: string;
  folderLabel: string;
  noFolder: string;
  versionLabel: string;
  minAndroidLabel: string;
  summaryOptionalLabel: string;
  summaryPlaceholder: string;
  whatsInsideLabel: string;
  uploadedSynced: string;
  failedLabel: string;
  packageIdLabel: string;
  specsLabel: string;
  apkFileLabel: string;
  whatsInsideModalHeading: string;
  noFeaturesYet: string;
  releaseNotesHeading: string;
  closeBtn: string;
  whatsappSubtitle: string;
  whatsappDirectTitle: string;
  copyNumberBtn: string;
  copiedNumberBtn: string;
  announcementBadge: string;
  dismissNotice: string;
  requestModalTitle: string;
  requestModalSubtitle: string;
  requestTypeLabel: string;
  requestTypeApk: string;
  requestTypePrompt: string;
  requestTypeFeedback: string;
  requestTitleLabel: string;
  requestTitlePlaceholder: string;
  requestDetailsLabel: string;
  requestDetailsPlaceholder: string;
  requestContactLabel: string;
  requestContactPlaceholder: string;
  submitRequestBtn: string;
  submittingRequest: string;
  requestSuccessTitle: string;
  requestSuccessDesc: string;
  sendAnotherRequest: string;
  requestErrorRequired: string;
  screenshotsHeading: string;
  screenshotsHint: string;
  guideHeading: string;
  tutorialBtn: string;
  videoAvailableHint: string;
  sortLabel: string;
  sortFeatured: string;
  sortPopular: string;
  sortLiked: string;
  sortNewest: string;
  whatsappSupportLabel: string;
  installAppBtn: string;
  iosInstallTitle: string;
  iosInstallStep1: string;
  iosInstallStep2: string;
  iosInstallStep3: string;
  offlineMessage: string;
  onlineMessage: string;
  premiumLockedPreviewNote: string;
  zoomImageBtn: string;
}

const EN_STRINGS: UiStrings = {
  uploadApkNav: 'Upload APK',
  requestNav: 'Request',
  adminBtn: 'Admin',
  adminPanelBtn: 'Admin Panel',
  requestShortBtn: 'Request',
  apkPackagesTitle: 'Packages',
  promptLibraryTitle: 'Library',
  apksLabel: 'APKs',
  promptsLabel: 'Prompts',
  showingLabel: 'Showing',
  itemSingular: 'item',
  itemPlural: 'items',
  searchApkPlaceholder: 'Search APKs or features...',
  searchPromptPlaceholder: 'Search prompts...',
  allFolders: 'All Folders',
  noApkTitle: 'No APK packages uploaded yet',
  noPromptTitle: 'No prompts published yet',
  noMatchingApkTitle: 'No matching APK packages found',
  noMatchingPromptTitle: 'No matching prompts found',
  noApkDesc: 'Upload an .apk file above or sign in to the Admin Panel to publish builds, folders, and details.',
  noPromptDesc: 'Open the Admin Panel to add your first prompt templates and custom folders.',
  noMatchDesc: 'Clear your active search or folder filters to view all items.',
  clearFilters: 'Clear Filters',
  openAdminPanel: 'Open Admin Panel',
  requestPromptOrApk: 'Request APK / Prompt',
  whatsInside: "What's Inside",
  showAll: 'Show All',
  showLess: 'Show Less',
  appDetails: 'Preview',
  copyLink: 'Copy Link',
  copied: 'Copied',
  download: 'Download',
  preview: 'Preview',
  copy: 'Copy',
  copyPrompt: 'Copy Prompt',
  premiumWhatsappApk: 'Premium · WhatsApp',
  premiumWhatsappPrompt: 'Premium · WhatsApp Order',
  premiumBadge: 'Premium',
  draftBadge: 'Draft',
  pinnedBadge: 'Pinned',
  downloadsUnit: 'downloads',
  copiesUnit: 'copies',
  likeLabel: 'Like',
  uploadTitleCompact: 'Upload APK Files (Line by Line)',
  uploadTitleFull: 'Upload Android APK Packages',
  uploadDescPrefix: 'Select one or multiple',
  uploadDescSuffix: 'files — each uploads line by line with glowing color depth.',
  setAppDetails: 'Set App Details',
  hideDetailsForm: 'Hide Details Form',
  chooseApkFiles: 'Choose APK Files',
  categoryLabel: 'Category',
  folderLabel: 'Folder',
  noFolder: 'No Folder',
  versionLabel: 'Version',
  minAndroidLabel: 'Min Android',
  summaryOptionalLabel: 'Short Summary (Optional)',
  summaryPlaceholder: 'Describe what this APK does...',
  whatsInsideLabel: "What's Inside the App (One item per line)",
  uploadedSynced: 'Uploaded · 100%',
  failedLabel: 'Failed',
  packageIdLabel: 'Package ID',
  specsLabel: 'Specs',
  apkFileLabel: 'APK File',
  whatsInsideModalHeading: "App Details — What's Inside",
  noFeaturesYet: 'No feature breakdown added yet. Edit this APK from the Admin Panel to list features inside the app.',
  releaseNotesHeading: 'Release Notes',
  closeBtn: 'Close',
  whatsappSubtitle: 'Tap the number below to open WhatsApp directly and send your message.',
  whatsappDirectTitle: 'WhatsApp Direct Message',
  copyNumberBtn: 'Copy',
  copiedNumberBtn: 'Copied',
  announcementBadge: 'Notice',
  dismissNotice: 'Dismiss notice',
  requestModalTitle: 'Request APK, Prompt or Feedback',
  requestModalSubtitle: 'Need a specific APK, custom Prompt, or want to share feedback? Send it directly to the Admin.',
  requestTypeLabel: 'Request Type',
  requestTypeApk: 'APK Request',
  requestTypePrompt: 'Prompt Request',
  requestTypeFeedback: 'Feedback',
  requestTitleLabel: 'App / Prompt Name *',
  requestTitlePlaceholder: 'e.g. CapCut Pro APK or AI Logo Prompt',
  requestDetailsLabel: 'Details *',
  requestDetailsPlaceholder: 'Describe the version, features, or prompt style you need...',
  requestContactLabel: 'Your WhatsApp / Name (Optional)',
  requestContactPlaceholder: 'e.g. 017... or your name',
  submitRequestBtn: 'Send Request',
  submittingRequest: 'Sending...',
  requestSuccessTitle: 'Request sent successfully!',
  requestSuccessDesc: 'Your request is saved and visible in the Admin Console.',
  sendAnotherRequest: 'Send Another',
  requestErrorRequired: 'Please enter both a name and details.',
  screenshotsHeading: 'Preview Screenshots',
  screenshotsHint: 'photos',
  guideHeading: 'Install & Usage Guide',
  tutorialBtn: 'Watch Video Tutorial',
  videoAvailableHint: 'Guide',
  sortLabel: 'Sort by',
  sortFeatured: 'Featured & Pinned',
  sortPopular: 'Most Popular',
  sortLiked: 'Most Liked',
  sortNewest: 'Newest First',
  whatsappSupportLabel: 'WhatsApp Support',
  installAppBtn: 'Install App',
  iosInstallTitle: 'Install ZINXART on iPhone / iPad',
  iosInstallStep1: 'Tap the Share icon at the bottom of Safari.',
  iosInstallStep2: 'Scroll down and choose "Add to Home Screen".',
  iosInstallStep3: 'Tap "Add" to launch ZINXART like a native app.',
  offlineMessage: 'You are offline — showing saved workspace view.',
  onlineMessage: 'Back online!',
  premiumLockedPreviewNote: 'Premium file/prompt is protected. Tap WhatsApp below to order & unlock.',
  zoomImageBtn: 'Full View',
};

const BN_STRINGS: UiStrings = {
  uploadApkNav: 'APK আপলোড',
  requestNav: 'রিকোয়েস্ট',
  adminBtn: 'অ্যাডমিন',
  adminPanelBtn: 'অ্যাডমিন প্যানেল',
  requestShortBtn: 'রিকোয়েস্ট',
  apkPackagesTitle: 'প্যাকেজসমূহ',
  promptLibraryTitle: 'লাইব্রেরি',
  apksLabel: 'APK',
  promptsLabel: 'Prompt',
  showingLabel: 'দেখানো হচ্ছে',
  itemSingular: 'টি আইটেম',
  itemPlural: 'টি আইটেম',
  searchApkPlaceholder: 'APK বা ফিচার খুঁজুন...',
  searchPromptPlaceholder: 'Prompt খুঁজুন...',
  allFolders: 'সব ফোল্ডার',
  noApkTitle: 'এখনো কোনো APK আপলোড করা হয়নি',
  noPromptTitle: 'এখনো কোনো Prompt প্রকাশ করা হয়নি',
  noMatchingApkTitle: 'কোনো মিলে যাওয়া APK পাওয়া যায়নি',
  noMatchingPromptTitle: 'কোনো মিলে যাওয়া Prompt পাওয়া যায়নি',
  noApkDesc: 'উপর থেকে .apk ফাইল আপলোড করুন অথবা অ্যাডমিন প্যানেল থেকে নতুন অ্যাপ, ফোল্ডার ও বিবরণ যোগ করুন।',
  noPromptDesc: 'অ্যাডমিন প্যানেল খুলে আপনার প্রথম Prompt টেমপ্লেট ও ফোল্ডার যোগ করুন।',
  noMatchDesc: 'সব আইটেম দেখতে চলমান সার্চ বা ফোল্ডার ফিল্টার পরিষ্কার করুন।',
  clearFilters: 'ফিল্টার সরান',
  openAdminPanel: 'অ্যাডমিন প্যানেল খুলুন',
  requestPromptOrApk: 'APK / Prompt রিকোয়েস্ট',
  whatsInside: 'ভেতরে যা থাকছে',
  showAll: 'সব দেখুন',
  showLess: 'কম দেখুন',
  appDetails: 'প্রিভিউ',
  copyLink: 'লিংক কপি',
  copied: 'কপি হয়েছে',
  download: 'ডাউনলোড',
  preview: 'প্রিভিউ',
  copy: 'কপি',
  copyPrompt: 'Prompt কপি',
  premiumWhatsappApk: 'প্রিমিয়াম · WhatsApp',
  premiumWhatsappPrompt: 'প্রিমিয়াম · WhatsApp দিয়ে নিন',
  premiumBadge: 'প্রিমিয়াম',
  draftBadge: 'ড্রাফট',
  pinnedBadge: 'পিন করা',
  downloadsUnit: 'ডাউনলোড',
  copiesUnit: 'কপি',
  likeLabel: 'পছন্দ',
  uploadTitleCompact: 'APK ফাইল আপলোড করুন (লাইন বাই লাইন)',
  uploadTitleFull: 'Android APK প্যাকেজ আপলোড করুন',
  uploadDescPrefix: 'একটি বা একাধিক',
  uploadDescSuffix: 'ফাইল বেছে নিন — প্রতিটি লাইন বাই লাইন গ্লোয়িং রঙে আপলোড হবে।',
  setAppDetails: 'অ্যাপের বিবরণ দিন',
  hideDetailsForm: 'ফর্ম লুকান',
  chooseApkFiles: 'APK ফাইল বেছে নিন',
  categoryLabel: 'ক্যাটাগরি',
  folderLabel: 'ফোল্ডার',
  noFolder: 'ফোল্ডার নেই',
  versionLabel: 'ভার্সন',
  minAndroidLabel: 'সর্বনিম্ন Android',
  summaryOptionalLabel: 'সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)',
  summaryPlaceholder: 'এই APK কী কাজ করে লিখুন...',
  whatsInsideLabel: 'অ্যাপের ভেতরে যা যা আছে (প্রতি লাইনে একটি করে)',
  uploadedSynced: 'আপলোড সম্পন্ন · ১০০%',
  failedLabel: 'ব্যর্থ হয়েছে',
  packageIdLabel: 'প্যাকেজ আইডি',
  specsLabel: 'তথ্য',
  apkFileLabel: 'APK ফাইল',
  whatsInsideModalHeading: 'অ্যাপের বিস্তারিত — ভেতরে যা থাকছে',
  noFeaturesYet: 'এখনো কোনো ফিচার তালিকা যোগ করা হয়নি। অ্যাডমিন প্যানেল থেকে এডিট করে ফিচার যোগ করতে পারবেন।',
  releaseNotesHeading: 'রিলিজ নোটস',
  closeBtn: 'বন্ধ করুন',
  whatsappSubtitle: 'নিচের নাম্বারে ক্লিক করলেই সরাসরি WhatsApp-এ মেসেজ দেওয়ার পেজ খুলে যাবে।',
  whatsappDirectTitle: 'সরাসরি WhatsApp মেসেজ',
  copyNumberBtn: 'কপি',
  copiedNumberBtn: 'কপি হয়েছে',
  announcementBadge: 'নোটিশ',
  dismissNotice: 'নোটিশ বন্ধ করুন',
  requestModalTitle: 'নতুন APK, Prompt বা মতামত পাঠান',
  requestModalSubtitle: 'আপনার পছন্দের কোনো APK, কাস্টম Prompt বা মতামত সরাসরি অ্যাডমিনের কাছে পাঠাতে পারেন।',
  requestTypeLabel: 'ধরন বেছে নিন',
  requestTypeApk: 'APK রিকোয়েস্ট',
  requestTypePrompt: 'Prompt রিকোয়েস্ট',
  requestTypeFeedback: 'মতামত / ফিডব্যাক',
  requestTitleLabel: 'অ্যাপ / Prompt-এর নাম *',
  requestTitlePlaceholder: 'যেমন: CapCut Pro APK বা AI Photo Prompt',
  requestDetailsLabel: 'বিস্তারিত লিখুন *',
  requestDetailsPlaceholder: 'কোন ভার্সন বা কী ধরনের ফিচার/Prompt চাচ্ছেন লিখুন...',
  requestContactLabel: 'আপনার WhatsApp / নাম (ঐচ্ছিক)',
  requestContactPlaceholder: 'যেমন: 017... অথবা আপনার নাম',
  submitRequestBtn: 'রিকোয়েস্ট পাঠান',
  submittingRequest: 'পাঠানো হচ্ছে...',
  requestSuccessTitle: 'রিকোয়েস্ট সফলভাবে পাঠানো হয়েছে!',
  requestSuccessDesc: 'আপনার রিকোয়েস্টটি অ্যাডমিন প্যানেলে সংরক্ষিত হয়েছে।',
  sendAnotherRequest: 'আরেকটি পাঠান',
  requestErrorRequired: 'অনুগ্রহ করে নাম এবং বিস্তারিত দুটোই লিখুন।',
  screenshotsHeading: 'স্ক্রিনশট ও প্রিভিউ',
  screenshotsHint: 'টি ছবি',
  guideHeading: 'ব্যবহারবিধি ও ইনস্টল গাইড',
  tutorialBtn: 'ভিডিও টিউটোরিয়াল দেখুন',
  videoAvailableHint: 'গাইড',
  sortLabel: 'সাজান',
  sortFeatured: 'পিন করা ও বিশেষ',
  sortPopular: 'সবচেয়ে জনপ্রিয়',
  sortLiked: 'সবচেয়ে পছন্দের',
  sortNewest: 'নতুনগুলো আগে',
  whatsappSupportLabel: 'WhatsApp সাপোর্ট',
  installAppBtn: 'অ্যাপ ইনস্টল',
  iosInstallTitle: 'iPhone / iPad-এ ZINXART ইনস্টল করুন',
  iosInstallStep1: 'Safari-এর নিচে থাকা Share বাটনে ট্যাপ করুন।',
  iosInstallStep2: 'নিচে স্ক্রল করে "Add to Home Screen" বেছে নিন।',
  iosInstallStep3: '"Add" চাপলেই অ্যাপের মতো হোম স্ক্রিনে যুক্ত হবে।',
  offlineMessage: 'ইন্টারনেট সংযোগ নেই — অফলাইন প্রিভিউ দেখানো হচ্ছে।',
  onlineMessage: 'আবার অনলাইন!',
  premiumLockedPreviewNote: 'প্রিমিয়াম ফাইল/প্রম্পট লক করা আছে। আনলক করতে নিচের WhatsApp বাটনে ট্যাপ করুন।',
  zoomImageBtn: 'বড় করে দেখুন',
};

export function getUiStrings(lang: LanguageCode): UiStrings {
  return lang === 'bn' ? BN_STRINGS : EN_STRINGS;
}
