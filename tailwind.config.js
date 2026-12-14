// Tailwind build config (same settings the pages used with the Tailwind CDN).
// Rebuild css/tailwind.css after changing classes in any page or script:
//   npx tailwindcss@3.4.17 -c tailwind.config.js -i css/tailwind.input.css -o css/tailwind.css --minify
// (build-cloudflare.js runs this automatically.)
module.exports = {
  content: ["./*.html", "./js/**/*.js"],
  darkMode: "class",
  theme: {
    extend: {
      fontFamily: { sans: ["Plus Jakarta Sans", "sans-serif"] },
      colors: {
        pharma: {
          navy: "#002A5C",
          blue: "#0493BB",
          white: "#FFFFFF",
        },
      },
    },
  },
};
