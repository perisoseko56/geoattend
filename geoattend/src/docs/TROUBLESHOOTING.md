



# Troubleshooting — Common Backend Errors

Debug guide for the most common issues when testing your API in Postman.

---

## 🔴 Problem: `POST /api/auth/register` returns 400

The register endpoint returns `400 Bad Request` when something is wrong with the data being sent or saved. Work through these checks **in order**:

### Check 1: Look at the actual error message in Postman

Postman will show a JSON response body. Click the **Body** tab on the response. It should look like one of these:

```json
{ "error": "Missing required fields" }
```
→ Your request body is missing one of the required fields. Go to Check 2.

```json
{ "error": "duplicate key value violates unique constraint \"students_student_id_key\"" }
```
→ A student with this `studentId` already exists. Use a different one (e.g., `STU002`).

```json
{ "error": "duplicate key value violates unique constraint \"students_email_key\"" }
```
→ Email already used. Use a different email.

```json
{ "error": "null value in column \"...\" violates not-null constraint" }
```
→ A required column is missing from your insert. Go to Check 3.

**Also check the terminal where `npm run dev` is running** — it often shows more detailed error logs.

---

### Check 2: Verify Your Postman Request Body

In Postman, on your Register request:

1. **Method** must be `POST`
2. **URL**: `http://localhost:4000/api/auth/register`
3. Click the **Body** tab
4. Select **raw** (NOT form-data, NOT x-www-form-urlencoded)
5. In the dropdown on the right (it says "Text" by default), change to **JSON**
6. The body content must be exactly:

```json
{
  "studentId": "STU001",
  "name": "Alex Johnson",
  "email": "alex@test.com",
  "password": "pass123",
  "department": "Computer Science"
}
```

❌ **Common mistakes:**
- Forgot to change "Text" to "JSON" → server can't parse the body → all fields appear missing
- Used `student_id` instead of `studentId` (the API expects camelCase)
- Trailing comma after the last field (invalid JSON)
- Missing quotes around keys
- Used single quotes `'` instead of double quotes `"`

✅ **Quick test:** click the **Headers** tab. There should be a `Content-Type: application/json` header (Postman auto-adds it when you pick JSON in the Body tab).

---

### Check 3: Verify Your Supabase Connection

The insert might be failing because the backend can't talk to Supabase.

**Test it:**

1. In your `.env` file, double-check:
```env
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SERVICE_KEY=eyJhbGc...
```
- `SUPABASE_URL` must be the full URL with `https://`
- `SUPABASE_SERVICE_KEY` must be the **service_role** key, NOT the anon key

2. Where to find these in Supabase:
- Go to your project → **Project Settings** → **API**
- "Project URL" → copy into `SUPABASE_URL`
- "Project API keys" section → click "Reveal" on **service_role** → copy into `SUPABASE_SERVICE_KEY`

3. **Restart the backend** after editing `.env`:
- Stop the server (Ctrl+C in the terminal)
- Run `npm run dev` again

> ⚠️ Changes to `.env` only take effect after restarting the server.

---

### Check 4: Verify Your Table Schema Matches the Code

If the SQL you ran in Supabase is missing a column or has a different name, the insert will fail.

Go to Supabase → **Table Editor → students**. The columns must be:

| Column | Type | Notes |
|--------|------|-------|
| `id` | uuid | Primary key, default `gen_random_uuid()` |
| `student_id` | varchar | UNIQUE, NOT NULL |
| `name` | varchar | NOT NULL |
| `email` | varchar | UNIQUE, NOT NULL |
| `password_hash` | text | NOT NULL |
| `department` | varchar | Nullable |
| `avatar` | text | Nullable |
| `created_at` | timestamp | Default NOW() |

If any are missing or named differently, re-run the SQL script from `BACKEND_SETUP.md` (drop the table first with `DROP TABLE students CASCADE;`).

---

### Check 5: Look at the Terminal Running `npm run dev`

The terminal is your best friend for debugging. After clicking Send in Postman, look at the terminal output. You should see something. If you see:

- **`TypeError: Cannot read properties of undefined`** → you might have a syntax/import error in your route file
- **`fetch failed`** → wrong Supabase URL
- **`Invalid API key`** → wrong service_role key
- **Nothing at all** → the request didn't reach your server. Check the URL and that the server is still running

---

## 🔴 Problem: `POST /api/auth/login` returns "Invalid credentials"

This happens for **one of three reasons**:

### Reason 1: The user was never created (most common!)

If your register request returned `400`, then **no user was saved to the database**. When you try to login, the server can't find them.

**Fix:** Fix the register error first (above). Then register a user successfully (you'll get a `201` response). THEN try login.

**Verify the user exists:**
- Go to Supabase → **Table Editor → students**
- You should see your test user in the rows
- If the table is empty → no user exists → registration silently failed

---

### Reason 2: Wrong studentId or password in the login request

The login body must EXACTLY match what you registered with.

If you registered with:
```json
{ "studentId": "STU001", "password": "pass123" }
```

You must login with:
```json
{ "studentId": "STU001", "password": "pass123" }
```

❌ Common mistakes:
- Different student ID (`STU01` vs `STU001`)
- Different password (typo, extra space)
- Different casing (`stu001` vs `STU001` — depends on your DB collation)

---

### Reason 3: Password hashing wasn't applied correctly

If your register code doesn't actually hash the password (or stores plain text), then `bcrypt.compare()` on login will always return false.

**Verify the hash worked:**
- Go to Supabase → `students` table → look at the `password_hash` column
- It should be a long random-looking string starting with `$2a$10$...` or `$2b$10$...`
- ❌ If it shows your plain password (`pass123`) → your register code isn't calling `bcrypt.hash()`

**Fix in `src/routes/auth.js`** — the register handler must include:
```javascript
const passwordHash = await bcrypt.hash(password, 10);

// Then insert passwordHash, not password
.insert([{
  student_id: studentId,
  name,
  email,
  password_hash: passwordHash,  // <-- the hashed version
  department,
}])
```

---

## 🩺 Diagnostic Workflow

Follow this exact order to debug:

```
1. Is the server running?
   → Visit http://localhost:4000 in your browser
   → Should see {"status":"GeoAttend API is running"}
   → If not: run `npm run dev` in the backend folder

2. Can you register a new user?
   → POST /api/auth/register with valid JSON body
   → Should return 201 + user object
   → Verify in Supabase: students table has a new row
   → If 400: fix using checks 1-5 above

3. Is the password stored as a hash?
   → Look at password_hash column in Supabase
   → Should be $2b$10$... (60-char gibberish)
   → If plain text: your register code is missing bcrypt.hash()

4. Can you log in with that exact user?
   → POST /api/auth/login with the SAME studentId + password
   → Should return 200 + token + user object
   → If 401: re-check your studentId and password match exactly
```

---

## 🛟 Still Stuck?

Copy these 3 things and review them together:

1. **The exact request body** you're sending in Postman (Body tab → raw → JSON)
2. **The exact response** you're getting back (status code + JSON body)
3. **The terminal output** from your `npm run dev` window after you click Send

In 90% of cases, the answer is one of:
- Body isn't set to JSON in Postman
- `.env` has wrong Supabase keys or wasn't reloaded
- User registration silently failed → no user in DB → login fails
- camelCase mismatch (`studentId` in code vs `student_id` in request)

