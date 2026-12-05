<div align="center">

# 🌀 UXpected Disaster
## Demo Video
[Watch the demo on Google Drive](https://drive.google.com/file/d/1WI65fPEm0q-UmMRcm7cy_cVxJR3Z7jsp/view?usp=sharing)

### The world's most frustrating signup page, built on purpose.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Open%20Now-ff0055?style=for-the-badge&logo=vercel&logoColor=white)](https://uxpected-disaster.vercel.app/)
![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind-CSS-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Deployed on Vercel](https://img.shields.io/badge/Vercel-Deployed-000000?style=for-the-badge&logo=vercel&logoColor=white)

**🔗 Live: [https://uxpected-disaster.vercel.app](https://uxpected-disaster.vercel.app/)**

*Open to everyone. No login required (ironically). Best experienced on mobile and desktop.*

</div>

---

## 📖 About

**UXpected Disaster** is a satirical, intentionally bad signup experience. It looks like a normal account-creation form, but every step is designed to test your patience: scattered input boxes, a character wheel for passwords, contradicting rules, shuffling calculators and a loading bar that refuses to finish.

It is a **UX anti-pattern playground**: a showcase of what *not* to do when designing forms, built with modern web technologies.

> ⚠️ **Disclaimer:** This is a parody project made for fun and learning. There is no backend, and no data is collected, stored or sent anywhere. Nothing you type leaves your browser.

---

## 🎮 Try It

👉 **[Open the live demo](https://uxpected-disaster.vercel.app/)**

Can you create an account? Most people can't. Share your completion time or your rage. 😈

---

## ✨ Features

The flow is one-way and has no progress bar, so you never know how many pages remain.

| Page | The Disaster |
|------|--------------|
| **1. Name** | A plain-looking field to get you started. |
| **2. Email** | 10 numbered grey boxes spawn at random, non-overlapping positions across the screen. Each box takes one character. Tap a box to type in it, and the email is assembled by box number. Fill them all and 10 more appear, reshuffled. |
| **3. Password** | There's no keyboard. Drag and drop characters from a spinning wheel into the slot area. Five rules constantly reshuffle, and some vanish every 10 seconds and return 3 seconds later, though they are still enforced. |
| **4. Captcha Stack** | Text captcha, puzzle slider, image selection, a button that runs away, and **3 rounds of arithmetic** on a calculator whose keys **shuffle every 1.5 seconds**. |
| **5. Loading** | The bar races to 99%, pauses briefly, then snaps back to 1% while the screen glitches (RGB split, scanlines, slice displacement). Finish it manually by dragging your finger from left to right. |

### 🎨 Global chaos
- **Eye-blasting neon UI** with mixed fonts, glitch text and rotating borders
- **Solid background** that changes colour over time (red, black, yellow, blue and more) and never moves
- **The whole signup platform drifts** around the screen in random directions, with sudden stops, zig-zags and dashes
- Movement pauses automatically while you drag, so the page stays (barely) usable

### 🔐 The 5 password rules
1. Must start and end with the letter **B**
2. Must be a **palindrome**
3. Must be at least **10 characters**
4. Must contain at least **4 vowels**
5. Must contain at least **2 special characters**

💡 *Hint: a valid example is `B!eaa#aae!B`. Try it if you give up.*

---

## 🛠️ Tech Stack

- **React** with **Vite**
- **Tailwind CSS** for styling
- **Framer Motion** for animations
- **Pointer Events API** for touch and mouse drag and drop
- **requestAnimationFrame** for the platform movement and loading bar
- **Vercel** for hosting

---

## 🚀 Run Locally

```bash
# 1. Clone the repository
git clone https://github.com/aditygarg732-ctrl/UXpected_Disaster.git

# 2. Go to the project folder
cd UXpected_Disaster

# 3. Install dependencies
npm install

# 4. Start the dev server
npm run dev
```

Then open **http://localhost:5173** (Vite's default port; check your terminal for the exact URL).

### Build for production

```bash
npm run build
npm run preview
```

---

## 📁 Project Structure

```
src/
├── components/
│   ├── NameStep.jsx          # Page 1
│   ├── EmailStep.jsx         # Scattered numbered boxes
│   ├── PasswordStep.jsx      # Rules + character wheel
│   ├── CharacterWheel.jsx    # Spinning drag-and-drop wheel
│   ├── CaptchaStep.jsx       # Captcha stack
│   ├── Calculator.jsx        # Shuffling-keypad arithmetic captcha
│   ├── LoadingStep.jsx       # 99% loop + glitch + manual drag
│   └── PlatformWrapper.jsx   # Chaotic moving container
├── App.jsx
└── main.jsx
```

*(Adjust the file names to match your actual repo.)*

---

## 🧠 What This Project Demonstrates

- Custom **pointer-based drag and drop** that works on mobile
- Collision-free random layout generation
- Timer-driven UI chaos with proper cleanup (no leaks, no double loops)
- Animation loops with `requestAnimationFrame`
- Accessibility awareness: `prefers-reduced-motion` support
- Using bad UX deliberately to understand good UX

---

## ⚠️ Accessibility Note

This project is intentionally hostile to usability and is **not** an example to follow. If you have photosensitive epilepsy or motion sensitivity, **please avoid the live demo**: it contains flashing colours, glitch effects and moving elements. Enable "Reduce motion" in your OS settings to tone down the movement and glitch effects.

---

## 🤝 Contributing

Got an even more annoying idea? Contributions are welcome!

1. Fork the repo
2. Create a branch: `git checkout -b feature/new-disaster`
3. Commit your changes: `git commit -m "Add a new disaster"`
4. Push: `git push origin feature/new-disaster`
5. Open a Pull Request

### 💡 Ideas for future disasters
- A captcha that asks you to identify your own mistakes
- Terms and conditions you must scroll for 60 seconds
- A "Confirm you're human" step that uses your microphone to make you sing
- A leaderboard of the fastest (and most patient) signups

---

## 📜 License

Released under the **MIT License**. Feel free to use, modify and share.

---

<div align="center">

**Made with 💀 and too much caffeine**

If this made you angry, give it a ⭐ on GitHub.

[**🌀 Try the Disaster →**](https://uxpected-disaster.vercel.app/)

</div>
