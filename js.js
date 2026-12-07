//TESTO COLORATO LINK
let coolors = [
  "#FF9900",
  "#FF4E4E",
  "#FF7DBC",
  "#7DA2FF",
  "#FFD37D",
  "#62D282",
  "#4251D6",
];

// console.log(coolors);
// document.addEventListener("DOMContentLoaded", () => {
//   linkColor();
// });

/////////////////////////////////////////////////////////////////
function linkColor() {
  const links = document.querySelectorAll("a");
  // console.log(links);
  links.forEach((link) => {
    if (link.classList.contains("nav")) {
    } else {
      // Verifica se il link ha la classe "nav"
      link.addEventListener("mouseenter", () => {
        // console.log("link");
        const randomColor = coolors[Math.floor(Math.random() * coolors.length)];
        // console.log(randomColor);
        link.style.color = randomColor;
      });

      link.addEventListener("mouseleave", () => {
        // if (link.classList.contains("nav")) {
        // link.style.color = "white"; // Colore originale
        // }
        link.style.color = "black"; // Colore originale
      });
    }
  });
}

// ─── MEDIA (usato da index.js e project.js) ─────────────────────
// Nel JSON scrivi il nome originale del file (es. 5a.jpg): il sito prova prima la versione ottimizzata (5a.webp) e, se non c'è ancora, l'originale.
// Le versioni ottimizzate le crea GitHub: vedi .github/optimize-media.mjs

// carica un file JSON
async function fetchData(url) {
  try {
    const response = await fetch(url);
    return await response.json();
  } catch (error) {
    console.error("Error fetching data:", error);
    return [];
  }
}

// prova gli indirizzi uno alla volta finché uno funziona (se nessuno funziona chiama onFail)
function setSources(el, urls, onFail) {
  let i = 0;
  const next = () => (i < urls.length ? (el.src = urls[i++]) : onFail?.());
  el.addEventListener("error", next);
  next();
}

// 5a.jpg → 5a.webp, 6a.mov → 6a.mp4
function optimizedName(file) {
  return file.replace(/\.(jpe?g|png)$/i, ".avif").replace(/\.(mov|m4v)$/i, ".mp4");
}

// i video in autoplay partono solo quando sono sullo schermo
const autoplayObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) target.play().catch(() => {});
      else target.pause();
    });
  },
  { rootMargin: "200px" },
);

// crea <img> o <video> in base all'estensione del file
// options = l'oggetto del JSON (autoplay, muted, controls, poster)
function createMedia(folder, file, options = {}) {
  const path = `./assets/${folder}/`;
  const isVideo = /\.(mp4|mov|m4v|webm)$/i.test(file);
  const el = document.createElement(isVideo ? "video" : "img");

  if (isVideo) {
    el.muted = options.muted ?? true;
    el.controls = options.controls ?? false;
    el.playsInline = true;
    // poster: quello del JSON, altrimenti <nome>_poster.webp
    el.poster = path + (options.poster || file.replace(/\.\w+$/, "_poster.webp"));

    if (options.autoplay && el.muted) {
      el.loop = true;
      el.preload = "none"; // si scarica solo quando arriva sullo schermo
      autoplayObserver.observe(el);
    } else {
      el.preload = "metadata";
    }
  } else {
    el.loading = "lazy"; // si scarica solo quando arriva sullo schermo
  }

  const files = [...new Set([optimizedName(file), file])];
  setSources(el, files.map((f) => path + f));
  return el;
}

//////

// function updateSelectionColor() {
//   const random = coolors[Math.floor(Math.random() * coolors.length)];
//   let styleTag = document.getElementById("dynamic-selection-style");

//   if (!styleTag) {
//     styleTag = document.createElement("style");
//     styleTag.id = "dynamic-selection-style";
//     document.head.appendChild(styleTag);
//   }

//   styleTag.innerHTML = `
//       ::selection {
//         background: ${random};
//         color: white;
//       }
//     `;
// }
// // Imposta un colore iniziale alla selezione
// window.addEventListener("DOMContentLoaded", () => {
//   const initial = coolors[Math.floor(Math.random() * coolors.length)];
//   const styleTag = document.createElement("style");
//   styleTag.id = "dynamic-selection-style";
//   styleTag.innerHTML = `
//       ::selection {
//         background: ${initial};
//         color: white;
//       }
//     `;
//   document.head.appendChild(styleTag);
// });
// // Cambia colore all'inizio della selezione
// document.addEventListener("mousedown", () => {
//   const selection = document.getSelection();
//   if (selection && selection.toString().length > 0) {
//     updateSelectionColor();
//   }
// });

// document.addEventListener("touchstart", () => {
//   const selection = document.getSelection();
//   if (selection && selection.toString().length > 0) {
//     updateSelectionColor();
//   }
// });
