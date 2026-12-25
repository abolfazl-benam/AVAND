// دیکشنری رشته‌های فارسی — تنها محل متن‌های UI (قانون SPEC: همه متن‌ها اینجا)
export const fa = {
  appName: "معلم‌یار",
  appDescription:
    "دستیار هوشمند معلمان خصوصی: مدیریت برنامه کلاس‌ها، شهریه و یادآوری‌ها",
  // عمومی
  save: "ذخیره",
  cancel: "انصراف",
  edit: "ویرایش",
  delete: "حذف",
  add: "افزودن",
  search: "جستجو",
  loading: "در حال بارگذاری…",
  error: "خطایی پیش آمد",
  confirm: "تأیید",
  back: "بازگشت",
  // ناوبری
  nav: {
    dashboard: "خانه",
    calendar: "تقویم",
    students: "دانش‌آموزان",
    finance: "امور مالی",
    settings: "تنظیمات",
  },
  // داشبورد
  dashboard: {
    title: "داشبورد",
    todaysSessions: "جلسه‌های امروز",
    thisWeek: "برنامه این هفته",
    debtWarning: "خانواده‌هایی که شهریه بدهی دارند",
    noSessionsToday: "امروز جلسه‌ای ندارید",
    markDone: "انجام شد",
  },
  // ورود
login: {
  title: "ورود به معلم‌یار",
  signInTab: "ورود",
  registerTab: "ثبت‌نام",
  registerSubmit: "ساخت حساب",
  submit: "ورود",
  name: "نام و نام خانوادگی",
  namePlaceholder: "مثلاً: ابوالفضل بنام",
  phoneLabel: "شماره موبایل",
  phonePlaceholder: "۰۹۱۲…",
  password: "رمز عبور",
},
  // دانش‌آموز
    students: {
    title: "دانش‌آموزان",
    addTitle: "دانش‌آموز جدید",
    editTitle: "ویرایش دانش‌آموز",
    empty: "هنوز دانش‌آموزی ثبت نکرده‌اید",
    limitReached: "پلن رایگان تا ۵ دانش‌آموز فعال است",
    fullName: "نام و نام خانوادگی",
    grade: "پایه",
    subject: "درس",
    parentPhone: "تلفن والدین",
    sessionRate: "شهریه هر جلسه (تومان)",
    notes: "یادداشت",
    active: "فعال",
    inactive: "غیرفعال",
    balance: "مانده حساب",
    sessionHistory: "تاریخچه جلسات",
    paymentHistory: "تاریخچه پرداخت‌ها",
  },
  // جلسات
  sessions: {
    new: "جلسه جدید",
    student: "دانش‌آموز",
    startTime: "ساعت شروع",
    duration: "مدت (دقیقه)",
    location: "محل برگزاری",
    locations: {
      home: "خانه من",
      student_home: "خانه دانش‌آموز",
      online: "آنلاین",
    },
    status: {
      scheduled: "برنامه‌ریزی‌شده",
      done: "انجام‌شده",
      canceled: "لغوشده",
      no_show: "غیبت",
    },
    topics: "مبحث امروز چه بود؟",
    conflictWarning: "تداخل با جلسه دیگر — باز هم ثبت کنم؟",
  },
  // مالی
  finance: {
    title: "امور مالی",
    recordPayment: "ثبت پرداخت",
    amount: "مبلغ (تومان)",
    paidAt: "تاریخ پرداخت",
    coversSessions: "شامل چند جلسه",
    method: "روش پرداخت",
    methods: { cash: "نقدی", card: "کارت", transfer: "کارت‌به‌کارت" },
    monthlySummary: "خلاصه ماه",
    owes: "بدهکار",
    clear: "تسویه",
  },
  // یادآوری
  reminder: {
    enabled: "یادآوری تلگرام",
    linkBot: "اتصال بات تلگرام",
    tomorrowMsg: "فردا ساعت {time} جلسه با {name}",
  },
} as const;
