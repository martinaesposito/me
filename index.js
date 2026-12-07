const fullContainer = document.getElementById("proj-container-full");
const gridContainer = document.getElementById("proj-container-grid");
const btnFull = document.getElementById("full");
const btnGrid = document.getElementById("grid");
const col1 = document.getElementById("proj-container-col-1");
const col2 = document.getElementById("proj-container-col-2");
const col3 = document.getElementById("proj-container-col-3");


const ORDER_FULL = [
  "stories-make-world",
  "about",
  "ocean",
  "inatto",
  "interdependence",
  "illumia",
  "raycast",
 "handling-parakeets",
  "bookofself",
  "estate",
  // "waggle",
];

const ORDER_GRID = [
  [ "ocean:70", "inatto:60", "raycast:50"],
  ["stories-make-world:45", "interdependence:45", "handling-parakeets:45", "estate:45" ],
  ["about:60", "illumia:70", "bookofself:45"],
];
// const ORDER_GRID = [
//   ["interdependence", "inatto", "raycast"],
//   ["stories-make-world", "handling-parakeets", "estate", "waggle"],
//   ["about", "illumia", "bookofself"],
// ];

async function fetchData(url) {
  try {
    const response = await fetch(url);
    return await response.json();
  } catch (error) {
    console.error("Error fetching data:", error);
    return [];
  }
}

let projects = [];

// async function generateProjects(url) {
//   const data = await fetchData(url);

//   data.forEach((project, index) => {
//     console.log(project);
//     // DIV PROGETTO
//     const createProjectDiv = () => {
//       const projDiv = document.createElement("div");
//       projDiv.classList.add("project");
//       projDiv.classList.add(project.Cover);
//       projDiv.id = project.Folder;

//       //click listner per apertura pagina progetto
//       projDiv.addEventListener("click", () => {
//         window.location.href = `project.html?project=${project.Folder}`;
//       });

//       //immagine di copertina
//       // const img = document.createElement("img");
//       // img.classList.add("img-cover");
//       // img.alt = project.Nome;

//       // img.src = `./assets/${project.Folder}/cover.webp`;
//       // img.onerror = () => {
//       //   // console.log("uff (png)");
//       //   img.src = `./assets/${project.Folder}/cover.gif`;

//       //   img.onerror = () => {
//       //     // console.log("uff (gif)");
//       //     img.remove();

//       //     const video = document.createElement("video");
//       //     video.classList.add("img-cover");
//       //     video.autoplay = true;
//       //     video.muted = true;
//       //     video.loop = true;
//       //     video.playsInline = true;
//       //     video.controls = false;
//       //     video.src = `./assets/${project.Folder}/cover.mp4`;
//       //     video.poster = `./assets/${project.Folder}/cover_poster.webp`;
//       //     console.log(video.poster);
//       //     projDiv.insertBefore(video, projDiv.firstChild);

//       //     video.onerror = () => {
//       //       // console.log("uff (mp4)");
//       //       video.remove();
//       //     };
//       //   };
//       // };

//         //immagine di copertina: cover.webp/.avif/.gif/.jpg/.png, se non c'è nessuna immagine prova cover.mp4
//   const img = document.createElement("img");
//   img.classList.add("img-cover");
//   img.alt = project.Nome;
//   const coverImages = ["webp", "avif", "gif", "jpg", "png"].map(
//     (ext) => `./assets/${project.Folder}/cover.${ext}`,
//   );
//   setSources(img, coverImages, () => {
//     const video = createMedia(project.Folder, "cover.mp4", { autoplay: true, poster: "cover_poster.webp" });
//     video.classList.add("img-cover");
//     img.replaceWith(video);
//   });

//       //titolo
//       const name = document.createElement("p");
//       name.classList.add("title");
//       name.textContent = project.Nome;
//       //info
//       const meta = document.createElement("p");
//       meta.classList.add("meta");
//       meta.classList.add("label");
//       meta.textContent = `${project.Anno} * ${project.Fields}`;

//       projDiv.appendChild(img);
//       projDiv.appendChild(name);
//       projDiv.appendChild(meta);

//       projects.push(projDiv);
//       return projDiv;
//     };

//     // Crea due div separati: uno per il layout full e uno per il grid
//     const fullProjDiv = createProjectDiv();
//     const gridProjDiv = createProjectDiv();

//     // Aggiungi al layout full
//     fullContainer.appendChild(fullProjDiv);

//     // Check if this is the last project
//     if (index === data.length - 1) {
//       // Force last project to go into column 3
//       col3.appendChild(gridProjDiv);
//     } else {
//       // Normal distribution for all other projects
//       if (index % 3 === 0) col1.appendChild(gridProjDiv);
//       else if (index % 3 === 1) col2.appendChild(gridProjDiv);
//       else col3.appendChild(gridProjDiv);
//     }
//   });

//   // console.log(fullContainer, col1, col2, col3);
// }

// DIV PROGETTO
function createProjectDiv(project) {
  const projDiv = document.createElement("div");
  projDiv.classList.add("project");
  projDiv.classList.add(project.Cover);
  projDiv.id = project.Folder;

  //click listner per apertura pagina progetto
  projDiv.addEventListener("click", () => {
    window.location.href = `project.html?project=${project.Folder}`;
  });

  //immagine di copertina
   //immagine di copertina: cover.webp/.avif/.gif/.jpg/.png, se non c'è nessuna immagine prova cover.mp4
  const img = document.createElement("img");
  img.classList.add("img-cover");
  img.alt = project.Nome;
  const coverImages = ["webp", "avif", "gif", "jpg", "png"].map(
    (ext) => `./assets/${project.Folder}/cover.${ext}`,
  );
  setSources(img, coverImages, () => {
    const video = createMedia(project.Folder, "cover.mp4", { autoplay: true, poster: "cover_poster.webp" });
    video.classList.add("img-cover");
    img.replaceWith(video);
  });

  //titolo
  const name = document.createElement("p");
  name.classList.add("title");
  name.textContent = project.Nome;
  //info
  const meta = document.createElement("p");
  meta.classList.add("meta");
  meta.classList.add("label");
   meta.textContent = `${project.Anno} * ${project.Type}`;

    projDiv.appendChild(img);
  projDiv.appendChild(name);
  projDiv.appendChild(meta);

  projects.push(projDiv);
  return projDiv;
}

async function generateProjects(url) {
  const data = await fetchData(url);

  // trova un progetto dal nome della cartella
  const findProject = (folder) => {
    const project = data.find((p) => p.Folder === folder);
    if (!project) console.warn(`"${folder}" non trovato in projects.json`);
    return project;
  };

  // VISTA FULL
  ORDER_FULL.forEach((folder) => {
    const project = findProject(folder);
    if (project) fullContainer.appendChild(createProjectDiv(project));
  });

  // VISTA GRID
  // VISTA GRID
  const columns = [col1, col2, col3];
  ORDER_GRID.forEach((items, i) => {
    items.forEach((item) => {
      const [folder, height] = item.split(":"); // "raycast:45" → "raycast" e "45"
      const project = findProject(folder);
      if (!project) return;
      const projDiv = createProjectDiv(project);
      if (height) projDiv.style.setProperty("--cover-h", `${height}vh`);
      columns[i].appendChild(projDiv);
    });
  });
}

function setupSwitch() {
  btnFull.addEventListener("click", () => {
    btnFull.classList.toggle("selected");
    btnGrid.classList.toggle("selected");

    fullContainer.classList.toggle("hidden");
    gridContainer.classList.toggle("hidden");

    console.log(fullContainer, gridContainer);
  });

  btnGrid.addEventListener("click", () => {
    btnFull.classList.toggle("selected");
    btnGrid.classList.toggle("selected");

    fullContainer.classList.toggle("hidden");
    gridContainer.classList.toggle("hidden");
    console.log(fullContainer, gridContainer);
  });
}

window.addEventListener("DOMContentLoaded", () => {
  generateProjects("assets/projects.json");
  setupSwitch();
});

// projects.forEach((e) => {
//   e.addEventListener("click", () => {});
// });
