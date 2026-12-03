# Loyiha: VANTAGE

**Loyiha maqsadi**: o'quvchilar va o'qituvchilar uchun turli fanlardan testlar to'plamlarini berish.

**O'quvchilar** uchun IELTS, matematika milliy sertifikat kabi turdagi asosan o'quvchilar o'qiydigan testlar.
**O'qituvchilar** uchun esa attestatsiya kabi turdagi o'qituchilar uchun testlar.


## Loyiha Strukturasi
```text
Telegram bot orqali ro'yxatdan o'tadi
                    |
                    |
                    \/
Veb sayt orqali login va paroli bilan o'z accountida testlar yechadi.
```

## Loyihada ishlatiladigan texnologiyalar
Telegram bot: python-telegram-bot 22.3

Backend: Django, django-rest-framework, drf-spectacular, JWT Auth

Frontend: HTML, CSS, JS

Database: PostgeSQL

## Loyiha uchun foydalaniladigan platformalar
Code hosting: GitHub

Version Control: Git

Database (PostgreSQL): Neon

Backend: Render Service

Telegram Bot: Render Service

Telegram bot & Backend monitoring: Instatus

## 1. Telegram bot

## Telegram bot flow
User telegram botga kiradi, /start bosadi, va pastda buttons chiqadi:
```text
 _________________________________________     ______________________________________
|            Ro'yxatdan o'tish            |   |        Adminga murojaat qilish       |
|_________________________________________|   |______________________________________|

 _________________________________________     _____________________________________
|       Ro'yxatdan o'tish qoidalari       |   |              Ta'riflar              |
|_________________________________________|   |_____________________________________|

 ____________________________________________________________________________________
|                           Ro'yxatdan o'tkanimni tekshirish                         |
|____________________________________________________________________________________|
```

### Ro'yxatdan o'tish ni bossa:

Bot:
```text
Avval ro'yxatdan o'tish qoidalarini bilib olish tavfsiya qiliandi
(ko'rish uchun Ro'yxatdan o'tish qoidalari tugmasini bosing).
Username:
```
User:
```text
user input
```
Bot:
```text
Login:
```
User:
```text
user input
```
Bot:
```text
Muvaffaqiyatli ro'yxatdan o'tdingiz.
Login: xxxx
Parol: xxxx
Web saytga kiring -> shu login va parol bilan kiring.
```

### Adminga murojaat qilish ni bossa:
Bot:
```text
Adminlar telegram username lari:
1. @ADMIN1_ID
2. @ADMIN2_ID
```

### Ro'yxatdan o'tish qoidalari ni bossa:
Bot:
```text
O'zingiz uchun akkount yarating.

Username: Sizning platformadagi ismingiz
Login va parol: Platoformaga kirish uchun foydalaniladi

Uchalasini ham o'zingiz o'ylab toping.

Qoidalar:
1. Har biri kamida 4 ta belgilardan iborat bo'lsin.
2. Parolda kamida 1 ta harf va 1 ta raqam bo'lishi kerak

Adminga murojaat:
Agar:
1. ma'lumotlaringizni o'zgartirmoqchi bo'lsangiz
2. platformadan foydalanishda qiyinchilik bo'lsa
3. platformada yoki telegram botda xatolik bo'lsa

adminga murojaat qiling
```

### Ta'riflar ni bossa:
```text
Siz subsciption.user.plan ta'rifidasiz

Bepul - platformaga kirish va cheklangan testlar
VIP - Bepul + hamma testlar
```

## 1. Frontend

Frontend qismidagi beriladigan chizmalar tasavvur uyg'otish va layout tuzishda yordam bo'lishi uchun.
Qat'iy qoidalar emas. Va albatta AI yaxshiroq, qulayroq, zamonaviyroq layout qila olsa freestyle qilishga ruxsat,
faqat sahifalar orasidagi flow buzilmasligi kerak.

### Login oynasi:
```text
 ___________________________________________________________________________________
|             VANTAGE                                                               |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                  Text                                             |
|                                                                                   |
|                          Login: [_______]                                         |
|                                                                                   |
|                          Parol: [_______]                                         |
|                                                                                   |
|                                 Button                                            |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|___________________________________________________________________________________|
```

O'rniga qo'yish uchun:

* Logo: VANTAGE dagi V ko'k, ANTAGE oq.
  * Text: Ro'yxatdan o'tkaningizni tasdiqlash uchun sizga berilgan login va parolingizni kiriting
  * Button: Tasdiqlash

### Login muvaffaqiyatli bo'lgandan keyingi sahifa
```text
 ___________________________________________________________________________________
|             VANTAGE                                                               |
|                                                                                   |
|                Salom, [username]👋!                                               |
|                Xush kelibsiz!                                                     |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                 ___________________________    _____________________________      |
|                | O'quvchilar uchun testlar |  | O'qituvchilar uchun testlar |     |
|                |___________________________|  |_____________________________|     |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|___________________________________________________________________________________|
```

Agar VIP planda bo'lsa ikkita to'rtburchakda chiqadi, faqat rasmdagidan kichikroq, qulay holatda,

Agar Bepul planda bo'lsa bitta to'rtburchakda Demo testlar degani chiqadi

### O'quvchilar | O'qituvchilar | Demo testlar ga bosgandan keyingi oyna
```text
 ___________________________________________________________________________________
|             VANTAGE                                                               |
|                                                                                   |
|                Fanlardan birini tanlang                                           |
|                                                                                   |
|                                                                                   |
|                Matematika       Fizika                                            |
|                                                                                   |
|                Ingliz tili      Informatika                                       |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|___________________________________________________________________________________|
```

1. Fanlar to'rtburchak bloklarda chiqadi.
2. Fanlar O'quvchilar | O'qituvchilar | Demo testlar, ya'ni hammasida bir xil chiqaveradi, garchi ichida birorta test bo'lmasa ham.

### Fan tanlagandan keyingi sahifa
```text
 ___________________________________________________________________________________
|             VANTAGE                                                               |
|                                                                                   |
|                Matematika                                                         |
|                Testlardan birini tanlang                                          |
|                                                                                   |
|                1. Test 01                                                         |
|                2. Test 02                                                         |
|                3. Test 03                                                         |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|___________________________________________________________________________________|
```

### Test tanlagandan keyingi sahifa
```text
 ___________________________________________________________________________________
|             VANTAGE                                                               |
|                                                                                   |
|                Test 01                                                            |
|                Yechishdan oldin o'qib oling                                       |
|                                                                                   |
|                Text                                                               |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                Button                                                             |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|___________________________________________________________________________________|
```

Text mazmuni:
```text
Vaqt: Xohlagancha ishlash mumkin.
Testlarni yakunlagandan so'ng izohlarni va testlarni to'g'ligini bilsa bo'ladi.
```

Button: Testni boshlash

### Test boshlangandan keyingi sahifa
```text
 ___________________________________________________________________________________
|             VANTAGE                                                               |
|                                                                                   |
|                Test 01                                                            |
|                                                                                   |
|                1. 2 + 2 = ?                                                       |
|                   ....                                                            |
|                2. 3 * 9 = ?                                                       |
|                   ....                                                            |
|                3. 10 - 9 = ?                                                      |
|                   ....                                                            |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                  Button                                           |
|                                                                                   |
|___________________________________________________________________________________|
```

1. Har bir savol pastida javoblar bo'ladi
   2. Button: Tugatish

### Test tugagandan keyingi sahifa
```text
 ___________________________________________________________________________________
|             VANTAGE                                                               |
|                                                                                   |
|                Test 01  -   Yakunlandi                                            |
|                                                                                   |
|                1. 2 + 2 = ?                                                       |
|                   a) 3    ❌                                                      |
|                   b) 4    ✅                                                      |
|                Izoh: ...                                                          |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                Button                                             |
|                                                                                   |
|___________________________________________________________________________________|
```

1. Button: Testlar ga qaytish

### Admin panel
```text
 ___________________________________________________________________________________
|             VANTAGE                                          Admin    Log out     |
|                                                                                   |
|  Menu                                                                             |
| [Overview]                                                                         |
|  Users                                    Users                   VIP Users       |
|  Subjects                                    1240                    320          |
|  Tests                                                                            |
|  Questions                                    Tests                   Attempts    |
|  Attempts                                    86                      5420         |
|  Subscriptions                                                                    |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|___________________________________________________________________________________|
```

1. Admin panelga kirish uchun admin login va parolini kiritish yetarli, va ular auto aniqlanishi kerak, ADMIN1_ID, ADMIN2_ID kabi

### Admin panel biror bo'lim tahminiy ko'rinishi
```text
 ___________________________________________________________________________________
|             VANTAGE                                          Admin    Log out     |
|                                                                                   |
|  Menu                           Users                                             |
|  Overview                        [  Search users  ]                               |
| [Users]                         All users                        + Add user       |
|  Subjects                                                                         |
|  Tests                          Ali Valiyev                      edit delete      |
|  Questions                      Sardor Karimov                   edit delete      |
|  Attempts                       Madina Akbarova                  edit delete      |
|  Subscriptions                                                                    |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|                                                                                   |
|___________________________________________________________________________________|
```

1. edit delete tugmalari sticker bo'lishi kerak

### Admin panel biror bo'limda data qo'shish tahminiy ko'rinishi
```text
 ___________________________________________________________________________________
|             VANTAGE                                          Admin    Log out     |
|                                                                                   |
|  Menu                          Tests                                              |
|  Overview                      Create Test                                        |
|  Users                         Title                                              |
|  Subjects                     [Test 01]                                           |
| [Tests]                        Description                                        |
|  Questions                    [Test haqida]                                       |
|  Attempts                      Subject                                            |
|  Subscriptions                 Matematika             v                           |
|                                Audience                                           |
|                                Student                v                           |
|                                Test type                                          |
|                                ⚫ Demo                                            |
|                                ⚪ Vip                                             |
|________________________________✅Active___________________________________________|
```

### Admin panel bir nechta savol bir nechta qo'shish
```text
 ___________________________________________________________________________________
|             VANTAGE                                          Admin    Log out     |
|                                                                                   |
|  Menu                         Questions                                           |
|  Overview                     Add Questions                                       |
|  Users                        Test 01                                             |
|  Subjects                     Question 1                                          |
|  Tests                         2 + 2 * 3 = ?                                      |
|  Questions                    a) 8                                                |
|  Attempts                     b) 10                                               |
|  Subscriptions               [+add another option]                                |
|                               Explanation                                         |
|                                2 + 6 = 8                                          |
|                              [+ Add another question]                             |
|                                                                                   |
|                                                                                   |
|___________________________________________________________________________________|
```

## 2. Ma'lumotlar bazasi
PostgreSQL

```text
Tables

+---------------------------+
|           USER            |
+---------------------------+
| PK id                     |
| UK telegram_id            |
| UK login                  |
|    username               |
|    password               |
|    is_active              |
|    date_joined            |
+---------------------------+
       |              |
       |              |
       v              v
+---------------------------+        +---------------------------+
|       SUBSCRIPTION        |        |          ATTEMPT          |
+---------------------------+        +---------------------------+
| PK id                     |        | PK id                     |
| FK user_id                |        | FK user_id                |
| FK plan_id                |        | FK test_id                |
|    started_at             |        |    completed_at           |
|    expires_at             |        |    correct_answers        |
|    status                 |        |    total_questions        |
+---------------------------+        +---------------------------+
       |                                         |
       v                                         |
+---------------------------+                    |
|           PLAN            |                    |
+---------------------------+                    |
| PK id                     |                    |
| UK name                   |                    |
|    duration               |                    |
|    is_active              |                    |
+---------------------------+                    |
                                                 |
                                                 v
                                    +---------------------------+
                                    |       USER_ANSWER         |
                                    +---------------------------+
                                    | PK id                     |
                                    | FK attempt_id             |
                                    | FK question_id            |
                                    | FK selected_option_id     |
                                    |    is_correct             |
                                    +---------------------------+


+---------------------------+
|          SUBJECT          |
+---------------------------+
| PK id                     |
| UK name                   |
|    description            |
|    is_active              |
+---------------------------+
             |
             | 1:N
             v
+---------------------------+
|           TEST            |
+---------------------------+
| PK id                     |
| FK subject_id             |
|    title                  |
|    description            |
|    target_audience        |
|    is_active              |
+---------------------------+
       |
       | 1:N
       v
+---------------------------+
|         QUESTION          |
+---------------------------+
| PK id                     |
| FK test_id                |
|    text                   |
|    explanation            |
|    order                  |
+---------------------------+
       |
       | 1:N
       v
+---------------------------+
|       ANSWER_OPTION       |
+---------------------------+
| PK id                     |
| FK question_id            |
|    text                   |
|    is_correct             |
|    order                  |
+---------------------------+
```

# 3. Backend

## 3.1. Umumiy arxitektura

Backend tizimning asosiy boshqaruv qismi hisoblanadi. Barcha ma'lumotlar va biznes logikasi Django backend orqali boshqariladi.

**Texnologiyalar:**
- Python
- Django
- Django REST Framework
- PostgreSQL (Neon)
- JWT Authentication
- drf-spectacular (API Documentation)

**Arxitektura:**

```text
          FRONTEND
              |
              | REST API
              |
       DJANGO BACKEND
              |
       +------+------+
       |             |
   TELEGRAM BOT   DATABASE
       |          PostgreSQL
       |
  Telegram API
```

- Frontend va Telegram bot backend bilan API orqali ishlaydi.
- Barcha ma'lumotlar yagona PostgreSQL bazasida saqlanadi.
- Telegram bot bazaga to'g'ridan-to'g'ri ulanmaydi.
- Asosiy biznes logikasi faqat backendda joylashadi.

## 3.2. Backend project structure

```text
vantage/
├── config/
│   ├── settings/
│   │   ├── base.py
│   │   ├── development.py
│   │   └── production.py
│   ├── urls.py
│   ├── asgi.py
│   └── wsgi.py
│
├── apps/
│   ├── users/
│   ├── subscriptions/
│   ├── subjects/
│   ├── tests/
│   └── attempts/
│
├── requirements/
├── .env
├── .env.example
├── .gitignore
├── manage.py
└── requirements.txt
```

**App vazifalari:**

- `users` — foydalanuvchilar, ro'yxatdan o'tish, autentifikatsiya va admin huquqlari.
- `subscriptions` — Free va VIP tariflari hamda obuna boshqaruvi.
- `subjects` — fanlar.
- `tests` — testlar, savollar va javob variantlari.
- `attempts` — test topshirish jarayoni, javoblar va natijalar.

## 3.3. User va Authentication

Custom User Model yaratiladi.

**USER:**

- `id` — PK
- `telegram_id` — UNIQUE, NULL bo'lishi mumkin (admin hisoblari uchun)
- `login` — UNIQUE
- `username`
- `password` — Django hashing orqali saqlanadi
- `is_active`
- `is_staff`
- `is_superuser`
- `date_joined`

**Ro'yxatdan o'tish:**

- Oddiy foydalanuvchilar faqat Telegram bot orqali ro'yxatdan o'tadi.
- Har bir Telegram ID faqat bitta akkauntga bog'lanadi.
- Login takrorlanmasligi kerak.
- Ro'yxatdan o'tishda foydalanuvchiga Free obuna biriktiriladi.
- Parol bazada ochiq ko'rinishda saqlanmaydi.

**Saytga kirish:**

- Foydalanuvchi login va parol orqali tizimga kiradi.
- JWT Access va Refresh tokenlar ishlatiladi.
- Foydalanuvchi faqat o'z akkauntiga tegishli ma'lumotlarni ko'ra oladi.

API:
- `POST /api/auth/login/`
- `POST /api/auth/token/refresh/`
- `POST /api/auth/logout/`
- `GET /api/auth/me/`

## 3.4. Admin Management

Tizimda bir nechta admin bo'lishi mumkin. Adminlar bitta umumiy Admin Dashboard orqali ishlaydi.

**Admin huquqlari:**

- `is_staff=True` — Admin Dashboard'ga kirish huquqi.
- `is_superuser=True` — to'liq boshqaruv huquqi.

**Admin yaratish qoidalari:**

- Dastlabki superuser serverda `createsuperuser` orqali yaratiladi.
- Faqat superuser yangi admin hisoblarini yaratishi mumkin.
- Faqat superuser admin huquqlarini o'zgartirishi yoki olib tashlashi mumkin.
- Oddiy admin boshqa admin yarata olmaydi va admin huquqlarini o'zgartira olmaydi.
- Superuser barcha adminlarni boshqarishi mumkin.
- Admin hisoblari superuser tomonidan Admin Dashboard orqali yaratiladi.

Admin API:
- `GET /api/admin/admins/` — adminlar ro'yxati.
- `POST /api/admin/admins/` — yangi admin yaratish.
- `PATCH /api/admin/admins/{id}/` — admin ma'lumotlarini o'zgartirish.
- `DELETE /api/admin/admins/{id}/` — adminni o'chirish yoki deaktivatsiya qilish.

Ushbu endpointlarga faqat superuser kira olishi kerak.

Admin huquqlari Django User Model orqali boshqariladi. Alohida ADMIN jadvali talab qilinmaydi.

## 3.5. Subscription va tariflar

Tizimda ikkita tarif mavjud:

- **Free** — demo testlardan foydalanish.
- **VIP** — barcha oddiy testlardan foydalanish.

Obuna tugaganda foydalanuvchining imkoniyatlari avtomatik Free darajasiga qaytadi.

Testlarga kirish huquqi backend tomonidan tekshiriladi. Frontend orqali cheklovlarni chetlab o'tish imkoni bo'lmasligi kerak.

## 3.6. Subjects va Tests

**Subject:**
- Fan nomi.
- Faollik holati.

**Test:**
- `subject_id`
- `title`
- `description`
- `target_audience` — STUDENT, TEACHER yoki ALL.
- `is_demo`
- `is_active`

**Question:**
- `test_id`
- `text`
- `explanation`
- `order`

**Answer Option:**
- `question_id`
- `text`
- `is_correct`
- `order`

Har bir savolda aynan bitta to'g'ri javob bo'lishi kerak.

**API:**
- `GET /api/subjects/`
- `GET /api/subjects/{id}/`
- `GET /api/tests/`
- `GET /api/tests/{id}/`

Talablar:
- Barcha faol fanlar ko'rsatiladi, hatto ularda hali test bo'lmasa ham.
- Testlar foydalanuvchining obunasi va tanlangan auditoriyasiga qarab filtrlanadi.
- Free foydalanuvchilar demo testlarni ko'radi.
- VIP foydalanuvchilar oddiy testlardan foydalana oladi.
- Test mavjud bo'lmasa, frontendga mos javob qaytariladi.

## 3.7. Attempts va natijalar

Har bir foydalanuvchining test topshirishi alohida Attempt hisoblanadi.

**ATTEMPT:**
- `user_id`
- `test_id`
- `started_at`
- `completed_at`
- `correct_answers`
- `total_questions`
- `status` — IN_PROGRESS, COMPLETED, ABANDONED.

**USER_ANSWER:**
- `attempt_id`
- `question_id`
- `selected_option_id`
- `is_correct`

Talablar:
- Test uchun vaqt cheklovi bo'lmaydi.
- Barcha savollar bitta sahifada ko'rsatiladi.
- Foydalanuvchi javoblarini belgilab, yakunda topshiradi.
- Javoblar backendda tekshiriladi.
- Test topshirilmaguncha to'g'ri javoblar va izohlar frontendga yuborilmaydi.
- Natijada har bir savol bo'yicha foydalanuvchi javobi, to'g'ri javob va izoh ko'rsatiladi.
- Testni qayta ishlash yangi Attempt yaratadi.
- Eski natijalar saqlanib qoladi.

**API:**
- `POST /api/attempts/`
- `GET /api/attempts/{id}/questions/`
- `POST /api/attempts/{id}/submit/`
- `GET /api/attempts/{id}/result/`
- `GET /api/attempts/my/`

## 3.8. Admin Dashboard API

Admin Dashboard quyidagi bo'limlarni boshqarish imkoniyatiga ega bo'lishi kerak:

- Overview — umumiy statistika.
- Users — foydalanuvchilar ro'yxati va boshqaruvi.
- Admins — adminlar boshqaruvi (faqat superuser).
- Subjects — fanlarni yaratish, tahrirlash va o'chirish.
- Tests — testlarni yaratish, tahrirlash va boshqarish.
- Questions — savollar va javob variantlarini boshqarish.
- Attempts — foydalanuvchilarning test natijalari.
- Subscriptions — obunalarni boshqarish.

Adminlar test, fan, savol va obunalarni boshqarishi mumkin. Adminlar boshqa adminlarni boshqara olmaydi.

## 3.9. Telegram Bot integratsiyasi

Telegram bot `python-telegram-bot 22.3` orqali alohida servis sifatida ishlaydi.

Bot quyidagi backend endpointlardan foydalanadi:

- `POST /api/internal/users/register/`
- `GET /api/internal/users/check-registration/`

Talablar:
- Bot foydalanuvchining Telegram ID'sini avtomatik oladi.
- Ro'yxatdan o'tish ma'lumotlari backendga yuboriladi.
- Backend barcha validatsiyalarni bajaradi va foydalanuvchini yaratadi.
- Bot backenddan kelgan natijaga qarab foydalanuvchiga javob beradi.
- Bot va backend o'rtasidagi maxsus endpointlar API Key yoki boshqa server-to-server autentifikatsiya bilan himoyalanadi.
- Maxfiy kalitlar faqat server environment variables ichida saqlanadi.

Telegram botning mavjud muloqot ketma-ketligi, tugmalari, matnlari va ro'yxatdan o'tish logikasi o'zgartirilmasligi kerak.

## 3.10. Xavfsizlik

- Parollar Django hashing orqali saqlanadi.
- JWT autentifikatsiyasi qo'llaniladi.
- Admin endpointlari permission orqali himoyalanadi.
- Superuser va oddiy admin huquqlari qat'iy ajratiladi.
- Foydalanuvchi boshqa foydalanuvchining shaxsiy ma'lumotlariga kira olmaydi.
- Test javoblari topshirishdan oldin oshkor qilinmaydi.
- Bot uchun maxsus endpointlar himoyalanadi.
- Maxfiy ma'lumotlar `.env` orqali boshqariladi.

## 3.11. Database

PostgreSQL (Neon) yagona ma'lumotlar bazasi sifatida ishlatiladi.

Asosiy jadvallar:

```text
USER
  |
  +---- SUBSCRIPTION ---- PLAN
  |
  +---- ATTEMPT ---- TEST
           |
           +---- USER_ANSWER ---- QUESTION
                                  |
                                  +---- ANSWER_OPTION

SUBJECT
  |
  +---- TEST
```

Django ORM orqali barcha ma'lumotlar boshqariladi.

## 3.12. Deployment

- Backend — Render Web Service.
- Telegram Bot — Render alohida service.
- Database — Neon PostgreSQL.
- Backend va bot alohida environment variables bilan sozlanadi.
- Frontend backend API bilan HTTPS orqali ishlaydi.

### 4.1. Talablarga rioya qilish

Loyihani ishlab chiqishda ushbu texnik topshiriqdagi talablar asosiy qoida hisoblanadi.

**Backend va Telegram Bot:**
- Belgilangan arxitektura va biznes logikasiga qat'iy rioya qilish.
- O'z tashabbusi bilan endpointlar, database struktura yoki biznes qoidalarini o'zgartirmaslik.
- Telegram botning mavjud flow'i, tugmalari, matnlari va ishlash tartibini o'zgartirmaslik.
- Yangi funksiyalarni o'zicha qo'shmaslik yoki mavjud funksiyalarni olib tashlamaslik.

**Frontend:**
- Belgilangan sahifalar, foydalanuvchi flow'i va funksionallikni saqlash.
- Ranglar uyg'unligi, tugmalar dizayni, shriftlar, o'lchamlar, joylashuv va responsive dizayn bo'yicha mustaqil yaxshilanishlar kiritish mumkin.
- UI/UX sifatini oshirish uchun yangi dizayn yechimlari taklif qilish mumkin.
- Biroq frontenddagi o'zgarishlar mavjud API, backend logikasi va foydalanuvchi flow'iga ta'sir qilmasligi kerak.

**Umumiy qoida:** Ijrochi frontend dizaynida kreativ yondashishi mumkin, ammo backend, Telegram bot va belgilangan funksional talablarni o'z xohishiga ko'ra o'zgartirishga ruxsat berilmaydi.