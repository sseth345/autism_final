export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        baseBlue: "#cfe8ff",
        baseGreen: "#d9f8e5",
        surface: "#f6fcff",
        accent: "#7ab8ff",
        calm: "#76b8ab",
      },
      boxShadow: {
        soft: "0 10px 40px rgba(122, 184, 255, 0.2)",
      },
    },
  },
  plugins: [],
};
