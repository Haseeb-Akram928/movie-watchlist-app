# 🍿 usePopcorn

A React-based movie search and watchlist application.

usePopcorn is a movie discovery app that lets you search for films, explore detailed information, rate movies, and keep a personal list of what you watched. It is built with React and powered by the OMDb API, and your list is saved in the browser.

![usePopcorn on a desktop screen: search results on the left, watched movies with statistics on the right](./images/desktop-view.png)

## ✨ Features

- **🔍 Movie search** - results from the OMDb database appear as you type (from 3 characters)
- **📄 Movie details** - release date, runtime, genre, IMDb rating, plot, cast and director
- **⭐ Personal ratings** - rate a movie from 1 to 10 with an interactive star component
- **📋 Watched list and statistics** - average IMDb rating, your average rating and average runtime
- **💾 Persistent data** - the list is stored in `localStorage`, no account required
- **📱 Responsive layout** - two panels side by side on desktop and tablet, stacked on phones
- **⌨️ Keyboard friendly** - everything can be reached with the keyboard, plus two shortcuts:

| Key      | Action                                                              |
| -------- | ------------------------------------------------------------------- |
| `Enter`  | Clear and focus the search bar (when no button or field is focused) |
| `Escape` | Close the movie details                                             |

## 🚀 Getting started

You need [Node.js](https://nodejs.org/) 24 (the version used in CI) and a free [OMDb API key](https://www.omdbapi.com/apikey.aspx).

1. Clone the repository and install the dependencies:

   ```bash
   git clone https://github.com/Haseeb-Akram928/movie-watchlist-app.git
   cd movie-watchlist-app
   npm install
   ```

2. Copy `.env.example` to a new file named `.env` and put your key in it:

   ```env
   VITE_OMDB_API_KEY=your_api_key_here
   ```

3. Start the development server and open http://localhost:5173:

   ```bash
   npm run dev
   ```

`.env` is ignored by Git. This only keeps the key out of the repository: Vite puts every `VITE_` variable into the JavaScript bundle, so anyone who opens a deployed copy of the app can read the key. Hiding it would need a small server between the app and OMDb.

### Scripts

| Command           | Description                           |
| ----------------- | ------------------------------------- |
| `npm run dev`     | Start the development server          |
| `npm run build`   | Create a production build in `dist`   |
| `npm run preview` | Serve the production build locally    |
| `npm run lint`    | Check the code with ESLint            |
| `npm test`        | Run the tests (OMDb is always mocked) |

## 🎬 Usage

1. **Search for movies:** type a title in the search bar.
2. **Explore details:** select a movie in the results to open its details. Select it again to close them.
3. **Rate and add:** choose a star rating, then press **+ Add to list**.
4. **Track statistics:** the panel above your watched list shows your averages.

## 🛠 Tech stack

- **React 19** and **Vite**
- **OMDb API** - movie database
- **CSS3** - styling
- **localStorage** - client-side data persistence
- **Vitest** and **Testing Library** - tests

## 📁 Project structure

```text
src/
├── App.jsx                 # layout, movie details and watched list
├── App.css
├── omdb.js                 # OMDb requests and error messages
├── components/
│   ├── StarRating.jsx      # reusable star rating
│   └── useMovies.jsx       # movie search hook
└── main.jsx
```

## ⚠️ Known limitations

- Only the first page of OMDb results (up to 10 movies) is shown.
- A rating cannot be edited: remove the movie from the list and add it again.
- The list belongs to one browser and is lost when its site data is cleared.
- A free OMDb key has a daily request limit.

## 🤝 Contributing

Contributions are welcome! For major changes, please open an issue first to discuss what you would like to change.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a pull request

## 📧 Contact

If you have any questions or suggestions, feel free to open an issue on GitHub.

Thanks to the OMDb API for the movie data and to the React community for its documentation and resources.

Happy movie watching! 🎬
