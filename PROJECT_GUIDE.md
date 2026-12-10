# Crave — شرح شامل للمشروع

> الملف ده مكتوب عشان يرجّعك الصورة الكاملة للمشروع من غير ما تحتاج تدوّر في الكود كله من الأول.
> اتكتب من قراءة ملفات المشروع الحالية في `F:\web\Crave` (الكود هو المصدر الأساسي، و`README.md` و`PRD.md` و`CLAUDE.md` مصادر مساعدة).
> **ملحوظة مهمة:** فيه اختلافات بين التوثيق القديم وسلوك الكود الحالي، خصوصاً موضوع SQLite مقابل PostgreSQL — وده موضّح بالتفصيل في قسم [ملاحظات مهمة واختلافات](#13-ملاحظات-مهمة-واختلافات-بين-التوثيق-القديم-والكود-الحالي).

## المحتويات

1. [المشروع ده إيه؟](#1-المشروع-ده-إيه)
2. [الصورة الكبيرة: مين بيستخدم الموقع وبيعمل إيه](#2-الصورة-الكبيرة)
3. [الـ Tech Stack](#3-الـ-tech-stack)
4. [تشغيل المشروع محلياً](#4-تشغيل-المشروع-محلياً)
5. [متغيرات البيئة `.env`](#5-متغيرات-البيئة-env)
6. [خريطة الصفحات والراوتس](#6-خريطة-الصفحات-والراوتس)
7. [هيكل المشروع (الشجرة)](#7-هيكل-المشروع)
8. [شرح الملفات ملف ملف](#8-شرح-الملفات-ملف-ملف)
9. [قاعدة البيانات (Prisma Schema)](#9-قاعدة-البيانات-prisma-schema)
10. [منطق الشغل في المشروع (Business Logic)](#10-منطق-الشغل)
11. [الهوية البصرية](#11-الهوية-البصرية)
12. [النشر على الإنتاج (Production)](#12-النشر-على-الإنتاج-production)
13. [ملاحظات مهمة واختلافات بين التوثيق القديم والكود الحالي](#13-ملاحظات-مهمة-واختلافات-بين-التوثيق-القديم-والكود-الحالي)
14. [حدود معروفة وحاجات ناقصة أو Placeholder](#14-حدود-معروفة-وحاجات-ناقصة)
15. [ازاي تعدّل على المشروع](#15-ازاي-تعدّل-على-المشروع)
16. [أوامر مفيدة (Cheatsheet)](#16-أوامر-مفيدة)
17. [أسئلة سريعة وحلول مشاكل شائعة](#17-أسئلة-سريعة-وحلول-مشاكل-شائعة)

---

## 1. المشروع ده إيه؟

**Crave** براند عطور فاخرة مصري. الموقع ده مش متجر إلكتروني تقليدي بـ Checkout ودفع أونلاين كامل، هو:

- **واجهة عرض (Showcase)** للبراند والمنتجات — الصفحات العامة للزوار.
- **نموذج طلب (Order Form)** جوه صفحة كل منتج: العميل بيملأ اسمه وتليفونه وعنوانه وطريقة الدفع، والطلب بيتحفظ في قاعدة البيانات.
- **لوحة تحكم (Admin Dashboard)** محمية بتسجيل دخول، لإدارة المنتجات والطلبات والعملاء والإشعارات وأرقام الدفع.

نقاط أساسية تحطها في بالك:

- الموقع **ثنائي اللغة**: عربي (الافتراضي، RTL) وإنجليزي (LTR)، والتبديل بينهم بيغيّر أول جزء من الرابط (`/ar/...` ↔ `/en/...`).
- التركيز الجغرافي الحالي: **مصر فقط**.
- عدد المنتجات المتوقع أقل من 10 عطور.
- الطلب مش بيتم دفع أونلاين فيه: الدفع واحد من **كاش عند الاستلام / فودافون كاش / إنستاباي**، ومصاريف الشحن بتتأكد مع العميل قبل الشحن، وده مكتوب صراحة في الفورم.
- لما يوصل طلب جديد: بيتحفظ في DB، وبيتعمل إشعار جوه الداشبورد، وبيتبعت تنبيه فوري للأدمن على **Telegram** (مش واتساب — الواتساب كان في خطة `PRD.md` الأصلية بس التنفيذ الحالي Telegram، وده موضّح تحت).

## 2. الصورة الكبيرة

المشروع له 3 أنواع مستخدمين:

| المستخدم | بيعمل إيه | الصلاحيات |
|---|---|---|
| **زائر / عميل** (من غير تسجيل دخول) | يتصفح الرئيسية والمنتجات، يبحث، يضيف للسلة (محلياً في المتصفح)، يملأ فورم طلب منتج واحد | يشوف المنتجات المتاحة (`isAvailable`) فقط في الصفحات العامة |
| **ADMIN** (مالك البراند) | يدير كل حاجة: منتجات (إضافة/تعديل/حذف/صور)، طلبات وحالاتها، عملاء، إشعارات، إعدادات أرقام الدفع | صلاحيات كاملة |
| **SHIPPING** (موظف شحن/دعم) | يشوف الطلبات ويغيّر حالتها، ويعلّم الإشعارات كمقروءة | محدود — الأكشنز الحساسة (منتجات، حذف إشعار، إعدادات) مقفولة قدامه حتى لو شاف الصفحة |

رحلة طلب كاملة:

1. العميل يدخل `/{lang}/products/{slug}` لمنتج متاح.
2. يملأ `OrderForm` (اسم، تليفون، عنوان، طريقة دفع، ملاحظات، وصورة إيصال اختيارية لو الدفع تحويل).
3. الـ Server Action `submitOrder` بيتحقق من البيانات بـ Zod، بيحفظ الطلب في DB، وبيعمل `Notification`، وبيبعت رسالة Telegram للأدمن.
4. الأدمن/الشحن يشوف الطلب في `/{lang}/dashboard/orders` ويغيّر حالته خطوة بخطوة من معلق لحد تم التسليم أو ملغي.

## 3. الـ Tech Stack

| الطبقة | الأداة | النسخة / ملحوظة |
|---|---|---|
| Framework | **Next.js** (App Router, Server Components, Server Actions) | `16.3.4` — شوف التحذير تحت |
| UI | **React** | `19.2.8` |
| لغة | **TypeScript** (strict) | `^5` |
| استايل | **Tailwind CSS v4** (`@tailwindcss/postcss`، من غير `tailwind.config` — التوكنز في `src/app/globals.css` بـ `@theme`) | `^4` |
| ORM + DB | **Prisma 7** على **PostgreSQL (Neon)** في الكود الحالي، بـ driver adapter رسمي `@prisma/adapter-pg` + حزمة `pg` | `prisma ^7.10.0` |
| Auth/Session | **iron-session** (كوكي مشفّرة) + **bcryptjs** | `iron-session ^9.0.1` |
| Validation | **Zod** | `^4.5.4` |
| رفع صور الإنتاج | **Neon Object Storage** (S3-compatible) عن طريق `files-sdk` + `@aws-sdk/client-s3` | bucket اسمه `product-images` |
| إشعارات | **Telegram Bot API** بـ `fetch` مباشر | من غير مكتبة |
| i18n | ملفات JSON في `src/app/[lang]/dictionaries/` | عربي افتراضي + إنجليزي |
| خطوط | Google Fonts عن طريق `next/font`: Cormorant Garamond + Inter + Cairo (+ Manrope للداشبورد) | — |
| Lint | ESLint 9 بالـ flat config (`eslint-config-next`) | `eslint.config.mjs` |
| Hosting إنتاج | **Railway** (`railway.toml`) + **Neon** للـ DB والـ storage | انظر قسم النشر |

> ⚠️ **تحذير Next.js 16 من ملف `AGENTS.md`:** النسخة دي فيها Breaking Changes عن اللي متعودين عليه: الـ `params` و`searchParams` بقوا `Promise` وبتتعملها `await`، والأنواع الجاهزة `PageProps<"/[lang]/...">` و`LayoutProps<"/[lang]">`، واللغة بتتقرأ بـ `lang()` من `next/root-params`، وحماية الراوتس في ملف اسمه `src/proxy.ts` مش `middleware.ts`. قبل ما تكتب أي كود جديد راجع أدلة النسخة في `node_modules/next/dist/docs/`.

## 4. تشغيل المشروع محلياً

### المطلوب قبل التشغيل

- Node.js مثبت، وحزمة المشروع مثبتة (`node_modules` موجودة أصلاً).
- **قاعدة PostgreSQL شغالة ويصلها رابطة صالحة في `.env`** — الكود الحالي بيرفض يشتغل بـ SQLite (انظر التنبيه تحت)، وملف `.env` الحالي مملي بـ `DATABASE_URL` من نوع Postgres (Neon) وفيه كمان متغيرات Neon Object Storage (`AWS_*`) وTelegram.

### الخطوات

```bash
# من جوه مجلد المشروع F:\web\Crave
npm install          # لو ناقصة حاجة
npm run dev          # يشغّل next dev
```

بعدين افتح: **http://localhost:3000** — هيعمل Redirect تلقائي لـ `/ar` (العربي الافتراضي).

### أوامر الـ `package.json`

| الأمر | بيعمل إيه |
|---|---|
| `npm run dev` | تشغيل التطوير (Next dev) |
| `npm run build` | `prisma generate && next build` — لازم كده عشان الـ Prisma Client بيـتولّد جوه `src/generated/prisma` |
| `npm run start` | تشغيل نسخة الإنتاج بعد الـ build |
| `npm run lint` | `eslint` على المشروع |
| (تلقائي) `postinstall` | `prisma skills sync \|\| exit 0` — بيحاول يزامن مهارات Prisma وبيتجاهل أي خطأ |

### تسجيل دخول الداشبورد

- الرابط: `http://localhost:3000/ar/login`
- حساب الأدمن بييجي من متغيرات `ADMIN_EMAIL` / `ADMIN_PASSWORD` وقت عمل الـ Seed (`npx prisma db seed`). القيم الافتراضية الموثقة في `.env.example` و`README.md` هي `ismail@crave.com` / `crave-admin-123` **لو مفيش قيم تانية ممليّة في `.env` الفعلي** — راجع ملف `.env` عندك (متكتبش الباسورد الحقيقي في أي ملف متشارك)، وغيّر الافتراضي ده قبل أي نشر عام.

> تنبيه تشغيل: أول مرة بعد سحب نسخة جديدة من Git ممكن تحتاج `npx prisma generate` لأن مجلد `src/generated/prisma` في `.gitignore` (متولّد محلياً، مش متخزن في الـ repo).

## 5. متغيرات البيئة (`.env`)

الملف المرجعي هو `.env.example`، والملف الفعلي `.env` **مش** بيتعملّه كوميت (في `.gitignore`) وجواه أسرار حقيقية. المتغيرات المستخدمة فعلياً في الكود:

| المتغير | مطلوب؟ | بيستخدم فين | ملاحظات |
|---|---|---|---|
| `DATABASE_URL` | **إلزامي** | `src/lib/prisma.ts` و`prisma.config.ts` و`prisma/seed.ts` | لازم يبدأ بـ `postgres`. الكود بيرمي Error واضح لو مش Postgres. |
| `SESSION_SECRET` | عملياً إلزامي | `src/lib/session-config.ts` | سر توقيع كوكي الـ Session. لو ناقص بيقع على قيمة افتراضية ضعيفة `"change-me-to-a-long-random-string"` — خطر في الإنتاج. |
| `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` | اختياري | `src/lib/telegram.ts` | لو أي واحد فيهم فاضي، الإشعارات بتتعطل بهدوء (warn في اللوج) والموقع بيكمل عادي. في نسختك المحلية الحالية التوكين مملي. |
| `PAYMENT_VODAFONE_NUMBER` / `PAYMENT_INSTAPAY_NUMBER` | اختياري | `src/lib/payment.ts` | دي Fallback بس — الأرقام الفعلية المعروضة للعميل الأولوية فيها لإعدادات الداشبورد المحفوظة في DB (انظر قسم الدفع). |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | للـ Seed بس | `prisma/seed.ts` | بتتعمل مرة وقت الـ seed لإنشاء حساب الأدمن. |
| `AWS_ENDPOINT_URL_S3` + `AWS_ACCESS_KEY_ID` + `AWS_SECRET_ACCESS_KEY` (+ `AWS_REGION`) | لنقل الصور لـ Neon Object Storage | `src/lib/upload.ts` | لو مش ممليّة، الصور بتتسجل محلياً في `public/uploads/...` كـ Fallback. في نسختك الحالية مجموعة، فالرفع بيروح Neon Storage. |
| `DATABASE_URL_UNPOOLED` + `NEON_BRANCH` | مش مستخدمة في كود التطبيق | (موجودة في `.env` المحلي) | دي متغيرات جاية من أدوات Neon (`neon env pull`). الـ Unpooled مفيده للـ Migrations على Neon. |

## 6. خريطة الصفحات والراوتس

كل الراوتس أخيرها لغة في أول الرابط: `/ar/...` أو `/en/...`. الرابط `/` من غير لغة بيعمل Redirect لـ `/ar`.

### صفحات عامة (من غير تسجيل دخول)

| الرابط | الملف | الوصف |
|---|---|---|
| `/` | `src/app/page.tsx` | Redirect لـ `/ar` |
| `/{lang}` | `src/app/[lang]/page.tsx` | الرئيسية: Hero، أشرطة براندات، كروت تصنيفات (رجال/نساء/للجنسين)، المميزة Best Sellers، بانر برومو، "جديد" (أول 4)، مميزات، آراء عملاء، نبذة البراند |
| `/{lang}/products` | `src/app/[lang]/products/page.tsx` | قائمة المنتجات المتاحة + فلترة بـ `?cat=HIM\|HER\|UNISEX` |
| `/{lang}/products/[slug]` | `src/app/[lang]/products/[slug]/page.tsx` | صفحة منتج: معرض صور + سعر/خصم + وصف وقصة + زرار سلة + فورم طلب (لو المنتج متاح) + منتجات تانية |
| `/{lang}/about` | `src/app/[lang]/about/page.tsx` | عن البراند وقيمه |
| `/{lang}/story` | `src/app/[lang]/story/page.tsx` | قصة البراند ورسالته |
| `/{lang}/contact` | `src/app/[lang]/contact/page.tsx` | بيانات تواصل (حالياً قيم ثابتة في الكود — انظر الحدود المعروفة) |
| `/{lang}/login` | `src/app/[lang]/login/page.tsx` | صفحة تسجيل دخول الداشبورد |
| `/product-storage/{...key}` | `src/app/product-storage/[...key]/route.ts` | **مش صفحة** — Route Handler بيقدم صور Neon Object Storage اللي لينكاتها مخزنة في DB بالشكل `/product-storage/products/<uuid>.jpg` |

### صفحات الداشبورد (محمية — أي زائر من غير Session بيتحول لـ `/{lang}/login`)

الحماية على مستويين: `src/proxy.ts` بيقطع أي وصول لـ `/ar/dashboard/*` و`/en/dashboard/*` من غير تسجيل، و`dashboard/layout.tsx` بيعيد التحقق بنفسه.

| الرابط | الملف | الوصف |
|---|---|---|
| `/{lang}/dashboard` | `dashboard/page.tsx` | نظرة عامة: إحصائيات (عدد منتجات، طلبات معلقة، تم التسليم، إيرادات، عملاء، إشعارات جديدة) |
| `/{lang}/dashboard/products` | `dashboard/products/page.tsx` | جدول منتجات بأسعارها ومخزونها الداخلي وحالاستها وعدد طلبات كل منتج |
| `/{lang}/dashboard/products/new` | `dashboard/products/new/page.tsx` | فورم إضافة منتج (ADMIN بس في الحفظ) |
| `/{lang}/dashboard/products/[id]` | `dashboard/products/[id]/page.tsx` | تعديل منتج + حذف (ADMIN بس) |
| `/{lang}/dashboard/orders` | `dashboard/orders/page.tsx` | كل الطلبات بالترتيب التنازلي + تغيير الحالة (ADMIN/SHIPPING) |
| `/{lang}/dashboard/customers` | `dashboard/customers/page.tsx` | تجميع العملاء برقم التليفون: عدد الطلبات وإجمالي الإنفاق |
| `/{lang}/dashboard/notifications` | `dashboard/notifications/page.tsx` | آخر 100 إشعار: تعليم كمقروء (الكل أو واحد) + حذف (ADMIN) |
| `/{lang}/dashboard/settings` | `dashboard/settings/page.tsx` | أرقام فودافون كاش وإنستاباي المعروضة للعميل (الحفظ ADMIN بس) |

## 7. هيكل المشروع

```
F:\web\Crave
├── .env / .env.example        # أسرار محلياً / قالب المتغيرات
├── AGENTS.md                  # تعليمة Next 16 المهمة (اقرأها قبل أي تعديل كود)
├── CLAUDE.md / PRD.md         # وثائق الخطة الأصلية والهوية والمتطلبات
├── README.md                  # شرح مختصر (بعضه قديم — شوف قسم 13)
├── PROJECT_GUIDE.md           # ← الملف ده
├── package.json / package-lock.json
├── next.config.ts             # رفع حد حجم الـ Server Actions لـ 30mb (للصور)
├── tsconfig.json              # alias "@/..." → "src/..."
├── eslint.config.mjs / postcss.config.mjs
├── prisma.config.ts           # كونفيج Prisma 7 (schema + migrations + seed + DB url)
├── railway.toml               # كونفيج النشر على Railway
├── neon.ts                    # تعريف bucket صور Neon Object Storage (product-images, public_read)
├── prisma/
│   ├── schema.prisma          # الـ Schema الحالي: PostgreSQL
│   ├── schema.production.prisma # نسخة مطابقة حالياً (للمعلومة فقط)
│   ├── seed.ts                # إنشاء الأدمن + 3 منتجات تجريبية
│   └── migrations/            # 5 Migrations (init → expand → images/screenshot → salePrice/settings → category)
├── public/                    # logo.png, background-2.jpg (Hero), background.jpg, أيقونات Next الافتراضية
├── UI/                        # مواصفات تصميم Sections 00–12 وصور مولّدة (مش كود شغال)
└── src/
    ├── proxy.ts               # حماية راوتس الداشبورد (بديل middleware في Next 16)
    ├── app/
    │   ├── page.tsx           # "/" → redirect لـ /ar
    │   ├── globals.css        # Tailwind v4 + توكنز الألوان والخطوط والظلال
    │   ├── favicon.ico
    │   ├── product-storage/[...key]/route.ts   # تقديم صور الـ Storage
    │   └── [lang]/
    │       ├── layout.tsx     # الخطوط + dir/lang + Header/Footer + CartProvider + بيانات البحث
    │       ├── page.tsx       # الرئيسية
    │       ├── dictionaries.ts            # جلب لغة الـ dictionary من الـ URL
    │       ├── dictionaries/ar.json / en.json
    │       ├── products/ ، products/[slug]/ ، about/ ، story/ ، contact/ ، login/
    │       └── dashboard/     # الصفحات الثمانية فوق + layout الداشبورد
    ├── lib/
    │   ├── prisma.ts          # PrismaClient واحد (Singleton) بـ Pg adapter — بيرفض غير Postgres
    │   ├── auth.ts            # getCurrentUser + requireAuth + requireRole
    │   ├── session.ts / session-config.ts   # iron-session (الكونفيج مفصول عشان يشتغل في Edge كمان)
    │   ├── products.ts        # كويريز المنتجات العامة + localizedProduct
    │   ├── payment.ts         # قراءة/حفظ أرقام الدفع من SiteSetting
    │   ├── telegram.ts        # إشعار طلب جديد على Telegram
    │   ├── upload.ts          # رفع/حذف/قراءة الصور (Neon Storage أو Fallback محلي)
    │   ├── actions/
    │   │   ├── auth.ts        # login / logout
    │   │   ├── order.ts       # submitOrder (فورم العميل)
    │   │   └── dashboard.ts   # كل أكشنز الداشبورد: منتجات، حالة طلب، إشعارات، إعدادات
    │   └── generated/prisma/  # Prisma Client المتولّد (gitignored — بيتولّد بـ prisma generate)
    └── components/
        ├── ui/                # Container, ButtonLink
        ├── site/              # Header, Footer, Logo, ProductCard, OrderForm, Cart*, SearchOverlay...
        ├── auth/              # LoginForm
        └── dashboard/         # ProductForm, OrderStatusSelect, SettingsForm, ConfirmDelete
```

مجلدات `.agent/` و`.agents/` و`.claude/` و`.cursor/` و`.devin/` أدوات/مهارات مساعدة لأدوات AI، مالهاش علاقة بتشغيل الموقع. و`dev.db` ملف SQLite متبقي من الفترة الأولى، الكود الحالي مش بيستخدمه.

## 8. شرح الملفات ملف ملف

### الإعدادات في الجذر

- **`next.config.ts`** — حاجة واحدة بس: `serverActions.bodySizeLimit = "30mb"` عشان رفع كذا صورة في فورم المنتج ميقعش عند حد الـ 1MB الافتراضي.
- **`tsconfig.json`** — Strict mode + alias `@/*` لـ `src/*` + بيضم أنواع `.next`.
- **`prisma.config.ts`** — كونفيج Prisma 7 الحديث: مكان الـ schema والـ migrations وأمر الـ seed (`tsx prisma/seed.ts`) ورابط الـ DB من `.env`.
- **`railway.toml`** — البيلد `npm run build`، والتشغيل `npm run start`، والـ healthcheck على `/en` بمهلة 180 ثانية، وإعادة المحاولة عند الفشل 5 مرات. التفاصيل في قسم النشر.
- **`neon.ts`** — بيعرف أن الـ bucket `product-images` من نوع `public_read` (ده اللي بيخلي صور المنتجات تتقرأ وتتعرض). مرتبط بأوامر Neon Tooling.

### `src/proxy.ts` — حماية الداشبورد

- بيشتغل على `/ar/dashboard/:path*` و`/en/dashboard/:path*` بس (Matcher).
- لو الـ Session مش مسجل دخول، بيحول الزائر لـ `/{lang}/login` بنفس اللغة الحالية.
- ده بديل `middleware.ts` في Next 16، ومقفل كطبقة أولى؛ الطبقة التانية في `dashboard/layout.tsx` والطبقة التالتة جوه كل Action بـ `requireRole`.

### `src/app/[lang]/layout.tsx` — العمود الفقري للواجهة

- بيقرأ `lang` من الـ URL، ولو مش `ar`/`en` بيعمل `notFound()`.
- بيحط على `<html>` القيمة `lang` و`dir` (`rtl` للعربي) ويحمّل الخطوط: **Cormorant Garamond** (الـ Serif اللاتيني)، **Inter**، **Cairo** (العربي).
- بيجلب قاموس اللغة الحالية، وكل المنتجات المتاجة، وبيحوّلها لـ `SearchableProduct[]` خفيفة (slug، اسم مترجم، سعر، صورة الغلاف) عشان البحث في الهيدر يشتغل فوراً من غير طلبات DB زيادة.
- بيغلّف الصفحة كلها بـ `CartProvider` ويركّب `Header` (فيها Announcement Bar + لوجو + أيقونات بحث/حساب/سلة + مبدل لغة + قائمة موبايل) و`CartHost` (درج السلة + أوفرلاي البحث) و`Footer`.

### `src/app/[lang]/dictionaries.ts` والقواميس

- `locales = ["ar", "en"]` والافتراضي `ar`.
- `getDictionary()` : بيقرأ اللغة من `next/root-params` (`lang()`) — ده ستايل Next 16 الجديد — وبيرجع الـ JSON المناسب، ولو اللغة غريبة بيقع على العربي.
- القواميس (`ar.json` / `en.json`) فيها كل نصوص الواجهة مرتبة بأقسام: `meta`, `nav`, `categories`, `footer`, `common`, `home`, `products`, `product`, `orderForm`, `about`, `story`, `contact`, `login`, `dashboard`, `cart`, `search`. **أي تعديل نص لازم يتعمل في الملفين بنفس المفاتيح.**

### `src/lib/prisma.ts`

- بينشئ `PrismaClient` مرة واحدة (Singleton على `globalThis` في التطوير عشان الـ Hot Reload ميكررش الاتصالات).
- بيستخدم `PrismaPg` adapter (مطلوب في Prisma 7).
- **بيرمي Error صريح لو `DATABASE_URL` فاضي أو مش بيبدأ بـ `postgres`** — دي النقطة اللي بتخلي SQLite القديمة متنفعش دلوقتي.

### `src/lib/products.ts`

الدوال دي كلها `React cache` وبترجع منتجات **متاحة فقط** (`isAvailable: true`) ومعاها صورها مرتبة بـ `position` تصاعدياً (الأولى هي الغلاف):

- `getProducts()` — كل المتاح.
- `getFeaturedProducts()` — المميزة في الرئيسية (بحد أقصى 4).
- `getProductsByCategory(cat)` — حسب التصنيف (الرئيسية بتاخد أول صورة لأول منتج كصورة كارت التصنيف).
- `getProductBySlug(slug)` — صفحة المنتج (ملحوظة: الدالة دي بترجع أي منتج حتى لو غير متاح لو عرفنا الـ slug بتاعه — بس الفورم والشراء بيختفوا).
- `getOtherProducts(excludeId)` — اقتراحات آخر الصفحة (3).
- `localizedProduct(p, lang)` — بيشتطّ الحقول ثنائية اللغة لاسم/وصف/قصة واحدة حسب اللغة + `primaryImage`.

### `src/lib/auth.ts` + الجلسة

- `getCurrentUser()`: بيقرأ `userId` من الـ Session، وبيجيب بيانات المستخدم الطازجة من الـ DB (الـ role في الـ Session للعرض، والقرارات الحقيقية من الـ DB).
- `requireAuth()`: لو مش مسجل → Redirect للـ `/login`.
- `requireRole(roles)`: فوق دي كمان، لو الدور مش من المسموح → Redirect للـ `/`.

الجلسة (`session-config.ts`): كوكي اسمها `crave_session`، مشفرة بـ iron-session، `httpOnly`، و`secure` في الإنتاج بس، و`sameSite: lax`، وعمرها أسبوع. الملف ده منفصل من غير أي استيراد من Prisma أو `next/headers` عشان نفس الكونفيج يشتغل في `proxy.ts` (Edge) وفي الـ Server العادي.

### أكشنز تسجيل الدخول (`src/lib/actions/auth.ts`)

- `login`: تحقق Zod (إيميل صالح + باسورد غير فاضي) → يدور على المستخدم بالإيميل (lowercase) → يقارن الباسورد بـ bcrypt → يعبّي الـ Session (userId، اسم، إيميل، دور) → Redirect لـ `/{lang}/dashboard`. أي فشل بيرجع رسالة خطأ عامة واحدة `login.error` (مش بيقول الإيميل غلط ولا الباسورد).
- `logout`: يدمّر الـ Session ويحوّل للـ Login بنفس اللغة.

### أكشنز الطلبات العامة (`src/lib/actions/order.ts`) — `submitOrder`

1. تحقق Zod: `productId` مطلوب، **الكمية عدد صحيح من 1 لـ 99** (افتراضي 1)، الاسم ≥ حرفين، التليفون ≥ 6، العنوان ≥ 3، طريقة الدفع واحدة من `COD | VODAFONE_CASH | INSTAPAY`، ملاحظات اختيارية.
2. يتأكد إن المنتج موجود ومتاح أصلاً (بالـ id المخفي في الفورم).
3. لو العميل رفع صورة إيصال، بتتحفظ عن طريق `upload.ts` في مجلد `orders`.
4. ينشئ الطلب في DB **مع لقطات مجمّدة (Snapshots) وقت الطلب**: `quantity` و`unitPrice` (السعر الفعلي بعد الخصم، محسوب من السيرفر مش من العميل) و`totalPrice = unitPrice × quantity` واسما المنتج باللغتين. الحالة بتاخد الافتراضي من الـ Schema: **`PROCESSING`** (انظر ملحوظة في قسم 14).
5. ينشئ `Notification` فيها الكمية والإجمالي: `طلب جديد #… — اسم العميل — <الكمية>× اسم المنتج — <الإجمالي> ج.م`.
6. يبعت إشعار Telegram بالتفاصيل (المنتج، الكمية، سعر الوحدة، الإجمالي، طريقة الدفع، رقم الطلب).
7. بيرجع `{ success: true }` فتظهر رسالة نجاح في الفورم.

وبنفس الملف فيه أكشن **`submitCartOrder`** لعملية شراء السلة: العميل بيبعت `productId + quantity` كل سطر بس (من غير أي سعر)، والسيرفر بيقرأ المنتجات من الداتابيز ويتحقق إنها كلها موجودة ومتاحة، وبيحسب كل الأسعار بنفسه، وبينشئ **طلب مستقل لكل منتج** (بنفس لقطات السعر والكمية) جوه Transaction واحدة + إشعار داشبورد واحد ملخّص للسلة + إشعار Telegram واحد بالإجمالي الكلي.

### أكشنز الداشبورد (`src/lib/actions/dashboard.ts`)

- `updateOrderStatus` — (ADMIN أو SHIPPING): بيحدّث حالة الطلب من الـ select وبيعمله `revalidate`.
- `createProduct` / `updateProduct` — (ADMIN): تحقق Zod كامل (الاسمين والوصفين مطلوبين، الـ slug بنمط `a-z0-9-` بس، سعر موجب، سعر خصم اختياري، مخزون ≥ 0، تصنيف، متاح/مميز check-box) + رفع صور جديدة + حذف صور قديمة مختارة أثناء التعديل. لو الـ slug مكرر بيرجع خطأ مفهوم `formErrorSlugExists` وبيمسح الصور اللي اترفعت لتوه عن طريق `cleanupNewImages`.
- `deleteProduct` — (ADMIN): بيحذف المنتج من DB وبيمسح ملفات صوره، وبيرجع لقائمة المنتجات. **طلبات المنتج مش بتتمسح**: علاقة `Order.product` على `ON DELETE SET NULL`، فالطلبات بتفضل موجودة بالكامل بـ `productId = NULL` وكل لقطاتها (الاسم والكمية والأسعار) سليمة. (صور المنتج بس هي اللي `Cascade`.)
- `markNotificationRead` / `markAllNotificationsRead` — (ADMIN أو SHIPPING).
- `deleteNotification` — (ADMIN بس).
- `saveSettings` — (ADMIN): بيحفظ رقمي فودافون كاش/إنستاباي في جدول `SiteSetting` (لو القيمة فاضية بيتمسح السجل ويرجع للـ fallback).

### `src/lib/payment.ts` — ترتيب أولوية أرقام الدفع

الرقم اللي العميل بيشوفه لما يختار فودافون كاش أو إنستاباي بييئي بالترتيب:

1. القيمة المحفوظة من الداشبورد (`SiteSetting`) — دي اللي الأدمن بيعدّلها.
2. متغيرات `.env` (`PAYMENT_*`).
3. قيم افتراضية مكتوبة في الكود: فودافون `01000000000` وإنستاباي `example@instapay`.

نفس المنطق بيغذي نموذج الإعدادات في الداشبورد عشان الحقول متبقاش فاضية.

### `src/lib/upload.ts` — الصور

- الأنواع المسموحة: JPG/PNG/WebP/GIF، والحد الأقصى **5 ميجابايت للصورة**.
- الاسم بيبقى UUID فمتتعارضش الملفات أبداً.
- لو متغيرات S3/Neon Storage موجودة (`storageConfigured()`): الرفع بيروح باكت `product-images` بمفتاح زي `products/<uuid>.jpg`، والرابط المخزن في DB بيبقى `/product-storage/products/<uuid>.jpg`.
- لو مش موجودة: Fallback محلي في `public/uploads/products/` (أو `orders/`) والرابط `/uploads/...`.
- `deleteUploadedImage(url)`: بيميز من البادئة ` /product-storage/` مقابل `/uploads/` ويمسح من المكان الصحيح — الحذف Best-effort وبيتبلع الأخطاء.
- `readStorageImage(key)`: بيقرأ الملف من الـ Storage ويرجّع بايتاته ونوعه من الامتداد، وده اللي بيخدمه راوت `/product-storage/[...key]` مع كاش `immutable` لمدة سنة.

### مكونات الواجهة العامة (`src/components/site/`)

- **`Header`** — شريط إعلان علوي (من القاموس) + شريط رئيسي من 3 مناطق (روابط | لوجو في النص | أيقونات)، وقائمة **Shop** منسدلة بالتصنيفات الثلاثة، وتنقّل موبايل منفصل.
- **`HeaderActions`** — أيقونة بحث (بتفتح الـ Search)، أيقونة حساب (بتودي للـ Login)، أيقونة سلة بعداد.
- **`SearchOverlay`** — بحث فوري في أسماء المنتجات المترجمة للغة الحالية (اللي الـ Layout مرّرها)، بحد أقصى 8 نتائج، وبيقفل بـ Escape أو الكليك بره. البحث Client-side بحت ومبيعملش طلبات سيرفر.
- **`CartProvider` + `store.ts`** — السلة عايشة في **localStorage** (المفتاح `crave-cart`) كمساحة تخزين مؤقتة للزائر، وده مقصود لأن العملاء مالهومش حسابات. الآلية: Store صغير بـ `useSyncExternalStore` بيحفظ كل تغيير في الـ localStorage بعد ما الصفحة تتحمّل (Hydration) عشان ميحصلش اختلاف بين السيرفر والمتصفح. فيه Add/Remove/UpdateQty/Clear وحساب العدد والمجموع بسعر الخصم لو موجود. (الستور بيتعمل مرة واحدة بـ Ref — إصلاح مهم: الاعتماد على هوية الـ reader كان بيصفّر السلة عند كل Render ويرجعها فاضية رغم وجودها في الـ localStorage.)
- **`CartDrawer`** — درج السلة الجانبي (بيعكس اتجاهه حسب اللغة): صورة واسم وسعر وعدد كل منتج، والإجمالي. فيه زر "اطلب الآن" لكل منتج (بيودي لصفحة المنتج)، وزر **"إتمام الطلب"** بيفتح فورم Checkout جوه الدرج نفسه (نفس حقول فورم الطلب المفرد + طريقة دفع + إيصال اختياري). عند الإرسال السيرفر بيحوّل السلة لطلبات حقيقية محفوظة بالكمية والسعر (انظر `submitCartOrder`) وبيتصفّر الـ localStorage، وبتظهر رسالة نجاح. حالة السلة الفارغة بتعرض دعوة لتسجيل الدخول.
- **`AddToCartButton`** — زرار في صفحة المنتج بيضيف المنتج الحالي وبيفتح الدرج.
- **`ProductCard`** — كارت منتج بصورة الغلاف، وبادج نسبة الخصم الذهبي فوق لو فيه `salePrice` أقل من السعر، والسعر القديم مشطوب جنب الجديد.
- **`ProductGallery`** — معرض صور صفحة المنتج: صورة كبيرة + أزرار مصغّرة للتنقل، وPlaceholder "CRAVE" لو مفيش صورة.
- **`OrderForm`** — الفورم العميلة (Client Component بـ `useActionState` على `submitOrder`): الحقول **وحقل الكمية** مع معاينة فورية للإجمالي (`unitPrice × quantity`)، واختيار طريقة الدفع، وبوكس رقم التحويل والطلب برفع إيصال بيظهر بس مع التحويل، وملاحظة مصاريف الشحن، ورسالة نجاح/`✓` بعد الإرسال.
- **`LanguageSwitcher`** — بيبني نفس مسار الصفحة الحالية باللغة التانية (بيشيل أول مقطع لغة ويحط التاني).
- **`MobileNav`**, **`Logo`** (صورة `/logo.png` بأبعادها الأصلية)، **`Footer`** (روابط وأيقونات سوشيال وخلاصة البراند)، و`ui/Container` و`ui/ButtonLink` أدوات عرض مشتركة.

### مكونات الداشبورد

- **`ProductForm`** (الأكبر، ~437 سطر) — فورم إضافة/تعديل منتج موحّد: الاسمين، الـ slug، السعر والخصم، المخزون، التصنيف، زراري "متوفر/مميز"، نص الوصف والقصة باللغتين، ومنطقة صور: الصور الحالية (التمرير فوقها للحذف ووضع "الغلاف" على الأولى) + رفع جديد مع معاينة فورية + ملحوظة الأنواع والحد الأقصى. بعد الحفظ الناجح بيتحول تلقائياً لقائمة المنتجات.
- **`OrderStatusSelect`** — select حالة الطلب، بيتبعت فوراً عند أي تغيير (`requestSubmit`).
- **`SettingsForm`** — فورم رقمي فودافون كاش وإنستاباي مع رسالة "تم الحفظ".
- **`ConfirmDelete`** — `<dialog>` تأكيد قبل حذف منتج.
- **`LoginForm`** — فورم دخول بسيط مربوط بأكشن `login` وبيعرض الخطأ العام الموحّد.

### صفحات محتوى ثابتة

- `about` و`story` صفحات نصية معتمدة كلها على القاموس.
- `contact` بتعرض 4 قيم **مكتوبة صراحة في الكود** (تليفون/واتساب `+20 100 000 0000` وإنستجرام `@crave.perfumes` وبريد `hello@crave-eg.com`) — دي قيم تجريبية على الأرجح ولازم تتعدّل من الملف نفسه؛ مفيش إعدادات لها في الداشبورد.

## 9. قاعدة البيانات (Prisma Schema)

الملف `prisma/schema.prisma` (ومثله `schema.production.prisma`) بيعرّف:

### الـ Enums

| الـ Enum | قيمه |
|---|---|
| `Role` | `ADMIN, SHIPPING` |
| `OrderStatus` | `PENDING, CONFIRMED, PROCESSING, SHIPPED, DELIVERED, CANCELLED` |
| `PaymentMethod` | `COD, VODAFONE_CASH, INSTAPAY` |
| `Category` | `HIM, HER, UNISEX` |

### الموديلات

| الموديل | الحقول الأساسية | علاقات وملاحظات |
|---|---|---|
| `User` | `name, email (unique), passwordHash, role` | حسابات الداشبورد بس؛ مفيش تسجيل عملاء في الموقع |
| `Product` | `slug (unique), nameAr/nameEn, descriptionAr/descriptionEn, storyAr/storyEn (اختياري), price, salePrice (اختياري), isAvailable, stock, featured, category` | ليه `images[]` و`orders[]` |
| `ProductImage` | `url, position` | تابع لمنتج واحد، `onDelete: Cascade`؛ الأسطر مرتبة بالـ `position` والأولى هي الغلاف |
| `Order` | `productId (اختياري), customerName, phone, address, paymentMethod, paymentScreenshot (اختياري), quantity, unitPrice, totalPrice, productNameAr, productNameEn, status (افتراضي PROCESSING), notes (اختياري)` | مرتبط بمنتج اختياري `onDelete: SetNull` — حذف المنتج مش بيمسح الطلب، واللقطات المجمّدة (`quantity/unitPrice/totalPrice/productNameAr/En`) بتحفظ تاريخ الطلب كاملاً مهما اتعدّل أو اتحذف المنتج لاحقاً |
| `Notification` | `message, read` | إشعارات الداشبورد البسيطة |
| `SiteSetting` | `key` (مفتاح أساسي), `value` | تخزين Key/Value — حالياً لأرقام الدفع بس |

الـ Migrations الخمسة بالترتيب: `init` ← `expand` ← `product_images_and_payment_screenshot` ← `add_sale_price_and_site_settings` ← `add_product_category`.

والـ Seed (`prisma/seed.ts`): بينشئ (أو يتأكد من وجود) حساب الأدمن من متغيرات `.env` (Upsert، فتشغيله تاني آمن)، وبيضيف لو مش موجودة 3 منتجات تجريبية مميزة: **عود رويال** (`oud-royal`، 850 ج.م، مخزون 20)، **أمبر نايت** (`amber-nuit`، 720 ج.م، مخزون 15)، **روز دي كريت** (`rose-de-crete`، 640 ج.م، مخزون 30) — كلها من غير صور ومن غير تصنيف محدد (الافتراضي `UNISEX`).

## 10. منطق الشغل

### 10.1 تعدد اللغات (i18n)

- اللغة في أول الرابط، وUtility واحدة `getDictionary()` بتجيب القاموس المناسب.
- العربي افتراضي واتجاهه RTL، وخطه Cairo. الإنجليزي LTR بخطوط لاتينية.
- منتجات الداتابيز نفسها ثنائية اللغة بالحقول (`nameAr/nameEn` إلخ)، ودالة `localizedProduct` هي اللي بتختار العرض حسب لغة الصفحة.
- البحث بيبحث في **الاسم المترجم للغة الحالية بس** (لأنه بيستهلك القائمة اللي الـ Layout جهّزها).

### 10.2 المنتجات والسعر والتوفر

- **السعر الفعلي في كل الموقع** = `salePrice` لو موجودة وأقل من `price`، وإلا `price`. القاعدة دي متكررة في الـ Card وصفحة المنتج والسلة، ووقت إنشاء الطلب السيرفر بيحسبها وبيجمّدها في الطلب (`unitPrice/totalPrice`) — فالداشبورد وإشعارات تيليجرام بعد كده بتقرأ من الطلب نفسه مش من سعر المنتج الحالي. ونسبة الخصم المعروضة على الكارت = `(1 - salePrice/price) × 100` مقربة.
- `isAvailable` هي اللي بتحكم **الظهور للعميل**: لو False المنتج بيختفي من الرئيسية والقوائم والبحث، وصفحة المنتج نفسها لو دخلتها بالرابط بتظهر بشارة "غير متوفر" من غير فورم طلب ولا زرار سلة. والسيرفر كمان بيرفض أي طلب (مفرد أو سلة) لمنتج غير متاح.
- `stock` العميل مش بيشوف الرقم نفسه، لكن بيشوف التحذير: **"قارب على الانتهاء"** بيظهر له لما الستوك يكون من 1 لـ 4 — كبادج على كارت المنتج (في الرئيسية والقوائم)، وكنص تنبيه في صفحة المنتج تحت شارة التوفر، وفي نتائج البحث، وفي درج السلة. ولو الستوك صفر المنتج بيظهر "غير متوفر" وفورم الطلب وزرار السلة بيختفوا من صفحة المنتج. **الستوك بيقل تلقائياً عند كل طلب ناجح** (دالة `decrementStock` جوه نفس Transaction إنشاء الطلب، بشرط ذرّي `stock >= quantity` فمبيحصلش سالب ولا تجاوز لما طلبين يتنافسوا على آخر القطع، وأي فشل بيرجّع الطلب كله). لو الكمية المطلوبة أكبر من المتاح، الطلب بيترفض من السيرفر من غير ما يتحفظ ولا الستوك يتغيّر. وفي الداشبورد: عمود المخزون في قائمة المنتجات وفورم التعديل بيعرضوا بادج **"قارب على الانتهاء"** لما الستوك يبقى أقل من 5، و**"نفد المخزون"** لو صفر.
- `featured` بيودّي المنتج لقسم "عطورنا المميزة" في الرئيسية (أقصى 4).
- `category` بيغذي كروت التصنيف في الرئيسية وتبويبات فلترة صفحة المنتجات.

### 10.3 دورة حياة الطلب

`PROCESSING` (افتراضي عند الإنشاء) → `CONFIRMED` → `SHIPPED` → `DELIVERED`، أو `CANCELLED` في أي وقت. كل تغيير بيتم من الـ select في صفحة الطلبات، ومتاح للـ ADMIN والـ SHIPPING. مفيش أي سجل تاريخي (Audit) لتغييرات الحالة ولا مين غيّرها.

### 10.4 الصلاحيات بالتفصيل

| الحاجة | زائر | SHIPPING | ADMIN |
|---|---|---|---|
| تصفح الموقع والطلب | ✅ | ✅ | ✅ |
| دخول أي صفحة داشبورد | ❌ (تحويل للـ Login من الـ Proxy) | ✅ | ✅ |
| تغيير حالة طلب | ❌ | ✅ | ✅ |
| تعليم إشعار/الكل كمقروء | ❌ | ✅ | ✅ |
| إضافة/تعديل/حذف منتج | ❌ | ❌ (الأكشن بيحوّله للرئيسية) | ✅ |
| حذف إشعار | ❌ | ❌ | ✅ |
| حفظ إعدادات الدفع | ❌ | ❌ | ✅ |

ملحوظة دقيقة: الصلاحيات بتتطبّق في الـ **Server Actions** (`requireRole`) وفي الـ Proxy/Layout للدخول نفسه، لكن صفحات الداشبورد نفسها (قائمة المنتجات، الإعدادات...) مش بتميّز بين الأدوار في العرض — مستخدم الـ SHIPPING هيشوف روابط كل الأقسام في السايدبار، والحفظ بس هو اللي هيترفض. كمان الـ Redirect بتاع `requireRole` بيروح لـ `/` من غير لغة (الروت هيحوّله تلقائياً لـ `/ar`).

### 10.5 إشعارات الطلبات الجديدة

مسار مزدوج عند كل طلب ناجح:

1. **داخل الداشبورد**: سجل `Notification` جديد (غير مقروء) بيظهر في صفحة الإشعارات وبيدخل في عدّاد "تنبيهات جديدة" في النظرة العامة.
2. **Telegram**: رسالة فورية بصيغة Markdown فيها كل تفاصيل الطلب، بتتبعت للأدمن على الـ Chat المكوّن. لو التوكين/الـ Chat ناقصين، الخطوة دي بتعدّي بهدوء (لج في السيرفر) من غير ما تكسر الطلب.

الخطة الأصلية في `PRD.md`/`CLAUDE.md` كانت إشعار **واتساب**، لكن التنفيذ الحالي Telegram بس — روابط الواتساب الموجودة في المشروع مجرد أيقونات فوتر عامة (`https://wa.me`) مش إشعارات شغالة.

### 10.6 السلة والبحث

- السلة محفوظة في `localStorage` المتصفح (مناسبة للزائر من غير حساب)، **لكن ليها Checkout حقيقي**: فورم "إتمام الطلب" جوه الدرج بيبعت بيانات العميل + قائمة `productId × quantity`، والسيرفر بيبني طلباً مستقلاً لكل سطر بكمية وسعر ولقطات اسم مجمّدة (`submitCartOrder`)، وبعد النجاح السلة بتتفضّى. الأسعار المعروضة في السلة استرشادية بس — السيرفر دايماً بيحسب من الداتابيز وبيتجاهل أي سعر جاي من المتصفح. وزر "اطلب الآن" لكل منتج لسه موجود كطريق مختصر لفورم الطلب المفرد في صفحة المنتج.
- البحث Overlay فوري على قائمة المنتجات المتاحة المحمّلة أصلاً مع الـ Layout.

### 10.7 إحصائيات الداشبورد

- الإيرادات = مجموع `totalPrice` المحفوظ على كل طلب (ما عدا الملغي) — Aggregate مباشر على الداتابيز، ومش بيتأثر بأي تعديل سعر لاحق على المنتجات.
- العملاء = تجميع الطلبات برقم التليفون (الاسم من آخر طلب، عدد الطلبات، والإجمالي = مجموع `totalPrice` المحفوظ).
- صفحة الطلبات بتعرض من لقطات الطلب نفسها: اسم المنتج وقت الشراء، الكمية، سعر الوحدة، والإجمالي — فبتفضل صح حتى لو المنتج اتعدّل أو اتحذف.
- "طلبات معلقة" في النظرة العامة بتعدّ اللي حالته `PENDING` تحديداً.

## 11. الهوية البصرية

- **الألوان** (توكنز Tailwind في `globals.css`): كريمي `#fbf8f4` (خلفية) وكريمي غامق `#f3ede5`، وبورجوندي `#720329` (الأساسي/اللون من اللوجو) و`#53021e` الغامق، وذهبي `#b98a50`، وحبر `#2a2226`. الفيب: فخامة كلاسيكية هادئة.
- **الخطوط**: عناوين لاتينية Cormorant Garamond (Serif)، ونصوص Inter، والعربي Cairo، والداشبورد Manrope.
- **اللوجو**: صورة `public/logo.png` الأصلية (اسم CRAVE الهندسي العريض بحرف A مميز) من غير تعديل، معروضة بأحجام متجاوبة في الهيدر والفوتر.
- خلفية الـ Hero الرئيسية صورة `public/background-2.jpg` بتغطية متدرجة داكنة على الشمال.

## 12. النشر على الإنتاج (Production)

الصورة الحالية من الكود والإعدادات (مش خطة الـ PRD القديمة):

- **الكود والاستضافة**: Railway — `railway.toml` بيعرّف البيلد `npm run build` (= `prisma generate && next build`) والتشغيل `npm run start`، مع Healthcheck على `/en` بمهلة 180 ثانية وRestart عند الفشل بحد أقصى 5 مرات.
- **قاعدة البيانات**: PostgreSQL مستضافة على **Neon**، والاتصال بيها عن طريق `DATABASE_URL` في متغيرات بيئة السيرفر. الـ Schema الحالي نفسه PostgreSQL (وملف `schema.production.prisma` نسخه طبق الأصل للتوثيق).
- **صور المنتجات**: Neon Object Storage، باكت `product-images` (تعريفه في `neon.ts`)، والصور بتتقدم للمتصفح عن طريق راوت التطبيق `/product-storage/...`.
- **المتغيرات اللازمة على السيرفر**: `DATABASE_URL` (Postgres) و`SESSION_SECRET` قوي، واختيارياً توكن تيليجرام ومتغيرات تخزين الصور `AWS_*`.
- **الـ repo**: GitHub ‏`github.com/esdkey/Crave`، الفرع `master`، وآخر حالة موثّقة وقت كتابة الملف: الشجرة نظيفة على آخر كوميت عن تخزين الصور في Neon.

خطوات النشر اليدوية لو احتجتها (من تعليقات الـ Schema نفسها): انسخ `schema.production.prisma` فوق `schema.prisma` (هما حالياً متطابقان) ← حط `DATABASE_URL` بتاعة Postgres في البيئة ← `npx prisma generate` ← `npx prisma migrate deploy` ← `npx prisma db seed` لإنشاء الأدمن.

## 13. ملاحظات مهمة واختلافات بين التوثيق القديم والكود الحالي

دي أهم حتة في الملف — الحاجات اللي لو اعتمدت على التوثيق القديم هتتخدع:

1. **`README.md` و`.env.example` بيتكلموا عن SQLite محلياً، والكود الحالي لا يقبل إلا PostgreSQL.** الـ `README` بيقول "Prisma + SQLite locally" وخطوات `prisma migrate dev` + `db seed`، والقالب بيحط `DATABASE_URL="file:./dev.db"`. لكن `schema.prisma` الحالي PostgreSQL و`src/lib/prisma.ts` بيرمي Error لو الرابط مش Postgres. ده حصل في كوميتات سبتمبر الأخيرة (التحول لـ Neon وتطلب Postgres). الخلاصة العملية: **شغّل الداتابيز على Postgres/Neon**، ولو عايز ترجع SQLite هتحتاج تعدّل الـ Schema وأدابتر `prisma.ts` بنفسك — (`prisma/seed.ts` لسه بيقدر يشتغل بالاتنين حسب بادئة الرابط، بس التطبيق نفسه لا).
2. **إشعارات الواتساب مش منفذة.** الـ `PRD` والـ `CLAUDE.md` بيتكلموا عن إشعار واتساب فوري عند الطلب. التنفيذ الفعلي: إشعار داخلي في الداشبورد + Telegram بس.
3. **استضافة الـ `PRD` المقترحة (Vercel للواجهة وRailway للباك إند منفصلين) تطورت** للواقع الحالي: تطبيق Next واحد على Railway + Neon للـ DB والـ Storage.
4. **أرقام التواصل في صفحة Contact قيم ثابتة في الكود** (`+20 100 000 0000` ورسائل مشابهة)، وروابط السوشيال في الفوتر عامة (`instagram.com` و`wa.me` من غير حساب/رقم).
5. **رقم فودافون/إنستاباي الافتراضي** لو الأدمن محفظش حاجة والـ `.env` فاضي: هيظهر رقم وهمي (`01000000000` / `example@instapay`) — لازم يتظبط من الداشبورد قبل أي استخدام حقيقي.

## 14. حدود معروفة وحاجات ناقصة

حاجات لازم تبقى عارفها وانت راجع للمشروع:

- **الحالة الافتراضية لطلب جديد `PROCESSING` وليست `PENDING`** في الـ Schema، بينما إحصائية "طلبات معلقة" في النظرة العامة بتعدّ `PENDING` بس — فالطلبات الجديدة مش هتظهر في العدّاد ده. محتاج قرار توحيد (إما تغيير الافتراضي لـ `PENDING` أو تعديل العدّاد).
- **المخزون مش بيرجع تلقائياً عند إلغاء طلب**: الخصم بيحصل عند إنشاء الطلب، لكن الأدمن لو لغى الطلب لازم يرجّع الكمية يدوياً بتعديل المنتج (مفيش منطق Restock عند الإلغاء).
- **تاريخ الـ migrations في `prisma/migrations` بصيغة SQLite** من الفترة الأولى، فمش بيتنفذ على Postgres كما هو (`migrate status` بيشتكي من اختلاف الـ provider). قاعدة Neon الحالية متزامنة مع الـ Schema بـ `db push`، وتغيير لقطات الطلب الأخيرة اتطبّق بـ SQL مباشر (مع Backfill للطلبات القديمة). لو عايز ترجع الـ migrations شغالة للإنتاج محتاج Baseline جديد بـ Postgres.
- **قسم "منتجات جديدة" في الرئيسية** بياخد أول 4 منتجات من نتيجة مرتبة بـ `createdAt` تصاعدياً (يعني الأقدم فعلياً) مش الأحدث.
- **أدوار**: مستخدم الـ SHIPPING شايف كل روابط الداشبورد؛ الحماية في الأكشنز بس. وتحويل الـ `requireRole` بيروح للجذر من غير لغة.
- **البحث** بيطابق الاسم المترجم للغة الحالية بس (مثلاً في العربي مش هيلاقي بالاسم الإنجليزي وبالعكس).
- **محتوى ثابت موزّع**: آراء العملاء و"البراندات" في الرئيسية (قائمة أسماء في كود الصفحة وقصص في القواميس) وشريط الإعلان، كلها نصوص تسويقية مش من DB.
- **بيانات الاتصال والسوشيال** قيَم تجريبية في الكود كما في النقطة 4 من القسم اللي قبله.
- **مفيش اختبارات** (لا وحدة ولا تكامل) في المشروع، وملفات `next.svg` و`vercel.svg` وأخواتها في `public/` مخلفات قالب Next الافتراضية غير المستخدمة.

## 15. ازاي تعدّل على المشروع

### تعديل نصوص الواجهة

عدّل النص في **الملفين** `src/app/[lang]/dictionaries/ar.json` و`en.json` بنفس المسار (مثلاً `home.heroTitle`)، وباقي الصفحة هتاخد القيمة الجديدة على طول.

### إضافة منتج

من الداشبورد: `/{lang}/dashboard/products/new` (ADMIN) — الاسمين والوصفين والـ slug والسعر والتقسيم والمخزون والصور. المنتج مش هيظهر للعملاء إلا لو `isAvailable` متفعّل. أو برمجياً عبر الـ Seed/DB لو عندك سكربت خاص.

### تغيير أرقام الدفع المعروضة للعميل

من الداشبورد: `/{lang}/dashboard/settings` (ADMIN) — بتتكتب في جدول `SiteSetting` وبتتقدم على أي قيم `.env`.

### تغيير ألوان أو خطوط

الألوان والظلال والخطوط كتوكنز في `src/app/globals.css` (قسم `@theme`)، والخطوط نفسها محمّلة في `src/app/[lang]/layout.tsx` (وManrope في `dashboard/layout.tsx`).

### تعديل قاعدة البيانات

1. عدّل `prisma/schema.prisma`.
2. ولّد Migration: `npx prisma migrate dev --name <الوصف>` (على Neon يفضّل رابط غير المجمّع `DATABASE_URL_UNPOOLED` في الـ Migrations).
3. ولّد الـ Client: `npx prisma generate` (أو هيحصل لوحده في `npm run build`).
4. لو التعديل لازم يوصل الإنتاج، الـ Migration بتتطبق بـ `npx prisma migrate deploy`.

### إضافة صفحة جديدة

اعمل مجلد/ملف تحت `src/app/[lang]/` بنفس نمط `about/page.tsx` (استلم `params` بـ `await`، اتحقق من `hasLocale`، هات القاموس بـ `getDictionary()`، واستخدم `Container`)، وضيف أي نصوص جديدة للملفين JSON بنفس المفاتيح.

> وقبل أي كود: راجع ملف `AGENTS.md` وتحذير Next 16، وادلة النسخة في `node_modules/next/dist/docs/`.

## 16. أوامر مفيدة

```bash
npm run dev                 # تشغيل التطوير http://localhost:3000
npm run build               # prisma generate + next build (زي نشر Railway)
npm run start               # تشغيل المبني للإنتاج
npm run lint                # ESLint

npx prisma generate         # إعادة توليد Prisma Client في src/generated/prisma
npx prisma migrate dev      # إنشاء وتطبيق Migration جديدة محلياً
npx prisma migrate deploy   # تطبيق الـ Migrations على قاعدة الإنتاج
npx prisma db seed          # تشغيل الـ Seed (أدمن + 3 منتجات تجريبية)
npx prisma studio           # فتح واجهة DB مرئية لفحص الجداول
```

## 17. أسئلة سريعة وحلول مشاكل شائعة

**المشروع بيرفض يشتغل وبيرمي خطأ عن `DATABASE_URL`؟**
لأنه لازم يكون رابط Postgres بيبدأ بـ `postgres...` (Neon حالياً). تأكد إن `.env` فيه الرابط الصحيح، وإنك مش ناسخ قالب `file:./dev.db` القديم من `.env.example` زي ما هو.

**مش قادر أدخل الداشبورد؟**
جرّب `http://localhost:3000/ar/login` بالحساب اللي اتعمل وقت الـ Seed. لو الحساب مش موجود خالص شغّل `npx prisma db seed`. ولو الـ Session قديمة/فاسدة امسح كوكيز الموقع من المتصفح (اسمها `crave_session`).

**منتج ضفته ومش ظاهر في الموقع؟**
اتأكد من تفعيل `isAvailable` (متوفر للعملاء). الصفحات العامة كلها بتفلتر على المتاح بس. وتأكد إنك بتدور في اللغة الصح برابط الـ slug الصح.

**الصور مش ظاهرة بعد الرفع؟**
لو الرفع راح Neon Storage، الرابط المخزن هيكون من الشكل `/product-storage/...` وبيتقدم من الراوت بتاعه. راجع إن متغيرات `AWS_*` في الـ `.env` ممليّة صح، وإن الـ Bucket onboarding مظبوط (Baket `product-images` بـ `public_read` في `neon.ts`). لو متغيرات التخزين ناقصة، الرفع بيقع محلياً في `public/uploads/products/` وده المفروض يظهر على طول في التطوير بس مش بيستمر بعد إعادة نشر ما فيهاش تخزين دائم.

**الطلبات الجديدة مش بتنبيه تيليجرام؟**
اتأكد إن `TELEGRAM_BOT_TOKEN` و`TELEGRAM_CHAT_ID` موجودين في الـ `.env` (أو في متغيرات بيئة السيرفر) — من غيرهم الموقع بيكمل والطلب بيتحفظ، بس من غير الرسالة وبيظهر تحذير `[telegram] NOT configured` في لوج السيرفر.

**العميل اختار فودافون كاش ومظهرش الرقم؟**
الرقم الأساسي بييئي من إعدادات الداشبورد ← الإعدادات، وبعدها من الـ `.env`، وبعدها الافتراضي. لو الـ Dashboard لقى قيمة فاضية في الاتنين هيظهر الافتراضي التجريبي فامسح/ظبط القيمتين من الداشبورد.

**زر السلة أو البحث مش بيستجيبوا؟**
دول Client Components شغالين في المتصفح (`CartProvider` على الـ Layout كله). لو السلة مش بتفتح غالباً الـ Hydration لسه مخلصتش أو حصل خطأ JS — افتح كونسول المتصفح.

---

*آخر كوميتات أساسية وصلت المشروع لحالته دي (سبتمبر 2026): إنشاء المشروع وواجهته والداشبورد → إعادة تصميم الرئيسية والداشبورد ورفع الصور والدفع والخصومات → كروت التصنيفات HIM/HER/UNISEX → درج السلة والبحث والاستعداد للنشر → التحول لـ PostgreSQL على Neon واشتراط `DATABASE_URL` → مواصفات تصميم UI وسكِيلز Neon → تخزين صور المنتجات في Neon Object Storage وتقديمها من `/product-storage`.*
