const projTitle = document.getElementById("proj-title");
const projCategory = document.getElementById("categoria");
const projInfo = document.getElementById("info");
const projDescription = document.getElementById("descrizione");
const projTeam = document.getElementById("team");
const projContext = document.getElementById("context");
const projRole = document.getElementById("role");
const gallery = document.getElementById("gallery");

// //fetch data JSON
// async function fetchData(url) {
//   try {
//     const response = await fetch(url);
//     return await response.json();
//   } catch (error) {
//     console.error("Error fetching data:", error);
//     return [];
//   }
// }

//URL
function getProjectFolderFromURL() {
  const urlParams = new URLSearchParams(window.location.search);
  return urlParams.get("project");
}

// load project details
async function loadProjectDetails() {
  const folderName = getProjectFolderFromURL();
  if (!folderName) {
    console.error("No project specified in URL");
    return;
  }
  const projects = await fetchData("./assets/projects.json");
  const currentProject = projects.find(
    (project) => project.Folder === folderName,
  );
  if (!currentProject) {
    console.error("Project not found:", folderName);
    return;
  }

  //TITLE
  projTitle.innerHTML = currentProject.Nome;

  //INFO
  const info = [currentProject.Anno, currentProject.Type].filter(Boolean).join(" * ");
  if (info) projInfo.innerHTML = info;
  else projInfo.style.display = "none";

  //DESCRIPTION
  if (currentProject.Descrizione && currentProject.Descrizione.trim() !== "") {
    projDescription.innerHTML = currentProject.Descrizione;
    linkColor();
  } else {
    projDescription.style.display = "none";
  }

  // ROLE
  if (currentProject.Role && currentProject.Role.trim() !== "") {
    projRole.innerHTML =
      "<span class='label'>Role</span> " + currentProject.Role;
  } else {
    projRole.style.display = "none";
  }

  // TEAM
  if (currentProject.Team && currentProject.Team.trim() !== "") {
    projTeam.innerHTML =
      "<span class='label'>Team</span> " + currentProject.Team;
  } else {
    projTeam.style.display = "none";
  }

  // CONTEXT
  if (currentProject.Context && currentProject.Context.trim() !== "") {
    projContext.innerHTML =
      "<span class='label'>Context</span> " + currentProject.Context;
  } else {
    projContext.style.display = "none";
  }

  // GALLERY
  loadGalleryFromMedia(currentProject);


  // PHOTO CREDITS: in basso a sinistra, sopra l'ultima immagine
  if (currentProject.PhotoCredits) {
    const credits = document.createElement("p");
    credits.id = "photo-credits";
    credits.classList.add("nav"); // stesso stile di full/grid in home
    credits.innerHTML = "Photo courtesy of " + currentProject.PhotoCredits;
    gallery.appendChild(credits);
  }
}

// "Click to play" per i video senza autoplay
function addClickToPlay(video, container) {
  const pIns_shadow = document.createElement("p");
  const pIns = document.createElement("p");
  // instructions
  pIns_shadow.innerHTML = "[ Click to play the video ]";
  pIns.innerHTML = "[ Click to play the video ]";
  pIns_shadow.classList.add("pVideoInstructions", "shadow");
  pIns.classList.add("pVideoInstructions");
  container.appendChild(pIns_shadow);
  container.appendChild(pIns);

  video.style.cursor = "pointer";
  video.classList.add("controls");

  // mostra il fotogramma al secondo 1 invece del nero
  video.addEventListener("loadedmetadata", () => (video.currentTime = 1), { once: true });

  let isPlaying = false;
  video.addEventListener("click", () => {
    if (isPlaying) {
      video.pause();
      isPlaying = false;
    } else {
      video.play().then(() => {
        pIns.remove();
        pIns_shadow.remove();
        isPlaying = true;
        video.controls = true;
        video.muted = false; // riattiva l'audio
      });
    }
  });
}

function createGalleryItem(media, folderName) {
  const container = document.createElement("div");
  container.classList.add("gallery-item");

  //LAYOUT
  if (media.layout) container.classList.add(media.layout);


    // SLIDESHOW
  if (media.type === "slideshow") {
    const untilEnd = media.interval === "end";
    const lists = Array.isArray(media.images[0]) ? media.images : [media.images];
    if (lists.length > 1) container.classList.add("side-by-side");

    const slots = lists.map((files) => {
      const frames = files.map((file) => {
        const el = createMedia(folderName, file, media); // passa autoplay/muted dal JSON
        if (el.tagName === "VIDEO") {
          el.classList.add("autoplay"); // stessa dimensione dei video in loop
          el.preload = "auto"; // carica subito tutti i video, così il cambio è immediato
          if (untilEnd) el.loop = false; // deve finire per passare al successivo
                    if (files.indexOf(file) > 0) el.removeAttribute("poster"); // il poster (fotogramma al secondo 1) farebbe un flashs
        } else {
          el.loading = "eager"; // carica subito tutte le immagini
        }
        if (media.height) el.classList.add(`h-${media.height}`);
        container.appendChild(el);
        return el;
      });
      return { frames, current: 0 };
    });

    // mostra solo l'elemento corrente; se è un video lo fa partire, gli altri video li mette in pausa
    const show = (slot) =>
      slot.frames.forEach((el, i) => {
        const visible = i === slot.current;
        el.style.display = visible ? "" : "none";
           if (el.tagName !== "VIDEO") return;
        if (visible) return el.play().catch(() => {});
        el.pause();
        if (untilEnd) el.currentTime = 0; // si riavvolge mentre è nascosto, così ricompare già all'inizio
      });

    let turn = 0; // quale riquadro cambia adesso
    const next = () => {
      const slot = slots[turn];
      slot.current = (slot.current + 1) % slot.frames.length;
      show(slot);
      turn = (turn + 1) % slots.length;
      wait(slot.frames[slot.current]);
    };
    // aspetta la fine del video oppure "interval" millisecondi, poi passa al successivo
    const wait = (el) => {
      if (untilEnd && el.tagName === "VIDEO") el.addEventListener("ended", next, { once: true });
      else setTimeout(next, untilEnd ? 1000 : media.interval || 1000);
    };

    slots.forEach(show);
    wait(slots[0].frames[0]);

    return container;
  }

  // IMAGE GROUP = più file affiancati, IMAGE / VIDEO = un file solo
  const isGroup = Array.isArray(media.images);
  if (isGroup) container.classList.add("side-by-side");
  const files = isGroup ? media.images : [media.src];

  files.forEach((file) => {
    const el = createMedia(folderName, file, media);

    // altezza (h-50, h-100…) nei gruppi e nei "contain"
    if (media.height && (isGroup || media.layout === "contain")) {
      el.classList.add(`h-${media.height}`);
    }

    // video singolo: in loop oppure "click to play"
    if (el.tagName === "VIDEO" && !isGroup) {
      if (el.loop) el.classList.add("autoplay");
      else addClickToPlay(el, container);
    }

    container.appendChild(el);
  });

  return container;
}

// async function checkFileExists(url) {
//   try {
//     const response = await fetch(url, { method: "HEAD" });
//     return response.ok;
//   } catch (error) {
//     return false;
//   }
// }

// function createGalleryItem(media, folderName) {
//   const container = document.createElement("div");
//   container.classList.add("gallery-item");

//   //LAYOUT
//   if (media.layout) {
//     container.classList.add(media.layout);
//   }

//   // IMAGE
//   if (media.type === "image") {
//     const img = document.createElement("img");
//     img.src = `./assets/${folderName}/${media.src}`;
//     if (media.layout === "contain") {
//       if (media.height) img.classList.add(`h-${media.height}`);
//     }
//     container.appendChild(img);
//   }

//   // IMAGE GROUP
//   if (media.type === "image-group") {
//     container.classList.add("side-by-side");

//     media.images.forEach((fileName) => {
//       const isVideo = fileName.split(".").pop().toLowerCase() === "mp4";

//       if (isVideo) {
//         const video = document.createElement("video");
//         video.src = `./assets/${folderName}/${fileName}`;
//         video.muted = media.muted ?? true;
//         video.controls = media.controls ?? false;
//         video.autoplay = media.autoplay ?? false;
//         video.playsInline = true;
//         video.loop = video.autoplay && video.muted;
//         video.classList.add(`h-${media.height}`);

//         container.appendChild(video);
//       } else {
//         const img = document.createElement("img");
//         img.src = `./assets/${folderName}/${fileName}`;
//         img.classList.add(`h-${media.height}`);
//         container.appendChild(img);
//       }
//     });
//   }

//   // VIDEO
//   if (media.type === "video") {
//     const video = document.createElement("video");
//     video.src = `./assets/${folderName}/${media.src}`;
//     video.muted = media.muted ?? true;
//     video.controls = media.controls ?? false;
//     video.autoplay = media.autoplay ?? false;
//     video.playsInline = true;
//     video.style.cursor = "pointer";

//     // Se autoplay e muted sono true, abilita il loop
//     if (video.autoplay && video.muted) {
//       video.loop = true;
//       video.classList.add("autoplay");
//     }
//     // poster
//     if (media.poster) {
//       video.poster = `./assets/${folderName}/${media.poster}`;
//     }

//     if (media.layout === "contain") {
//       if (media.height) video.classList.add(`h-${media.height}`);
//     }

//     let isPlaying = false;
//     if (!video.autoplay) {
//       const pIns_shadow = document.createElement("p");
//       const pIns = document.createElement("p");
//       // instructions
//       pIns_shadow.innerHTML = "[ Click to play the video ]";
//       pIns.innerHTML = "[ Click to play the video ]";
//       pIns_shadow.classList.add("pVideoInstructions");
//       pIns_shadow.classList.add("shadow");
//       pIns.classList.add("pVideoInstructions");
//       container.appendChild(pIns_shadow);
//       container.appendChild(pIns);

//       video.addEventListener("loadeddata", () => {
//         video.currentTime = 1;
//         video.pause();
//         video.classList.add("controls");
//       });

//       video.addEventListener("click", () => {
//         if (isPlaying) {
//           video.pause();
//           isPlaying = false;
//         } else {
//           video.play().then(() => {
//             pIns.remove();
//             pIns_shadow.remove();
//             isPlaying = true;
//             video.controls = true;

//             // Riattiva audio solo se non è in autoplay
//             if (!video.autoplay) {
//               video.muted = false;
//             }
//           });
//         }
//       });
//     }
//     container.appendChild(video);
//   }

//   return container;
// }

function loadGalleryFromMedia(project) {
  const folderName = project.Folder;
  const mediaList = project.Media;
  gallery.innerHTML = ""; // clear

  mediaList.forEach((media) => {
    console.log("Loading media:", media, typeof media);
    const element = createGalleryItem(media, folderName);
    gallery.appendChild(element);
  });
}

// Initialize when the DOM is fully loaded
window.addEventListener("DOMContentLoaded", () => {
  loadProjectDetails();
});
