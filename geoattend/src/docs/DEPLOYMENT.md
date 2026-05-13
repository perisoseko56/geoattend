
# Deployment Guide — Free Hosting

Deploy your GeoAttend app for free using:
- **Backend** → Render.com
- **Frontend** → Vercel.com
- **Database** → Supabase (already deployed in Setup step 1)

---

## PART A: Deploy the Backend to Render

### Step 1: Push Backend to GitHub

```bash
cd geoattend-backend
git init
git add .
git commit -m "Initial backend"
```

1. Create a new repo on GitHub named `geoattend-backend` (keep it private if you want).
2. Connect and push:

```bash
git remote add origin https://github.com/YOUR_USERNAME/geoattend-backend.git
git branch -M main
git push -u origin main
```

### Step 2: Deploy on Render

1. Go to https://render.com → Sign up with GitHub.
2. Click **New +** → **Web Service**.
3. Connect your `geoattend-backend` repo.
4. Configure:
   - **Name:** `geoattend-api`
   - **Region:** closest to you
   - **Branch:** `main`
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** **Free**
5. Add **Environment Variables** (click "Advanced"):
   - `SUPABASE_URL` = (your Supabase URL)
   - `SUPABASE_SERVICE_KEY` = (your service role key)
   - `JWT_SECRET` = (your random secret)
   - `FRONTEND_URL` = `https://your-frontend.vercel.app` (you'll update this after deploying frontend)
6. Click **Create Web Service**.
7. Wait ~3 minutes for the first build. You'll get a URL like `https://geoattend-api.onrender.com`.
8. Test it: visit the URL in your browser → you should see `{"status":"GeoAttend API is running"}`.

> ⚠️ **Render Free Tier Note:** Backend will sleep after 15 min of inactivity. First request after sleep takes ~30 sec. For class projects this is fine.

---

## PART B: Deploy the Frontend to Vercel

### Step 1: Push Frontend to GitHub

If your Magic Patterns project isn't on GitHub yet, export the code and push it:

```bash
git init
git add .
git commit -m "Initial frontend"
git remote add origin https://github.com/YOUR_USERNAME/geoattend-frontend.git
git push -u origin main
```

### Step 2: Deploy on Vercel

1. Go to https://vercel.com → Sign up with GitHub.
2. Click **Add New → Project**.
3. Import your `geoattend-frontend` repo.
4. Vercel auto-detects Vite. Configure:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
5. Add **Environment Variable**:
   - `VITE_API_URL` = `https://geoattend-api.onrender.com/api` (from Part A)
6. Click **Deploy**.
7. Wait ~2 minutes. You'll get a URL like `https://geoattend.vercel.app`.

### Step 3: Update Backend CORS

Go back to Render → your service → **Environment** → edit `FRONTEND_URL` to your Vercel URL → Save. Render will redeploy automatically.

---

## PART C: Final Testing Checklist

Visit your live frontend URL and verify:

- [ ] You can register a new account
- [ ] You can log in and reach the dashboard
- [ ] Today's classes load from the backend
- [ ] Location permission modal appears on Mark Attendance
- [ ] Browser asks for real location access
- [ ] Marking attendance creates a row in Supabase `attendance` table
- [ ] History page shows real records
- [ ] Analytics shows real stats
- [ ] Logout works

---

## 🌟 Bonus: Custom Domain (Optional, Still Free)

1. Buy a cheap domain (~$10/year) from Namecheap, or use a free `.tk` from Freenom.
2. In Vercel → Project → **Settings → Domains** → Add your domain.
3. Update your DNS records as Vercel instructs.

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| `CORS error` on frontend | Make sure `FRONTEND_URL` in Render matches your Vercel URL exactly (with `https://`) |
| `401 Unauthorized` | Token expired or missing. Log out and log in again. |
| `Outside classroom range` even when present | Check that your classroom's latitude/longitude in the `classes` table is correct. Use Google Maps right-click to get exact coords. |
| Backend takes 30s to respond | Render free tier sleeping. Normal — upgrade to paid tier ($7/mo) if needed. |
| Geolocation denied | User denied browser permission. Show them how to re-enable in browser settings. |

---

## 📦 What You've Built

✅ Full-stack GPS attendance app
✅ Secure auth with JWT + bcrypt
✅ Real PostgreSQL database
✅ Geofence-verified attendance using Haversine formula
✅ Deployed on free tier infrastructure
✅ Total monthly cost: **$0**

Great job! 🎉
