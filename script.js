
/* Henry's Personal Portfolio — script.js */

document.addEventListener("DOMContentLoaded", () => {
  const menuToggle = document.getElementById("menuToggle");
  const siteNav = document.getElementById("siteNav");

  const lightbox = document.getElementById("lightbox");
  const lightboxImage = document.getElementById("lightboxImage");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxClose = document.getElementById("lightboxClose");

  const gallery = document.querySelector(".gallery-swipe-track");
  const favoritesCarousel = document.getElementById("favoritesCarousel");
  let favoriteDragMoved = false; // true only if the mouse actually dragged the carousel

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  // Current year
  const yearElement = document.getElementById("year");

  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }

  // Mobile navigation
  if (menuToggle && siteNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = siteNav.classList.toggle("open");

      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute(
        "aria-label",
        isOpen ? "Close navigation" : "Open navigation"
      );
    });

    siteNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        siteNav.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation");
      });
    });
  }

  // Detect which supplied photos are available
  document.querySelectorAll("img.user-photo").forEach((img) => {
    const showImage = () => {
      if (img.naturalWidth > 0) {
        img.classList.add("photo-loaded");
        img.style.display = "block";
      }
    };

    const showPlaceholder = () => {
      img.classList.remove("photo-loaded");
      img.style.display = "none";
    };

    img.addEventListener("load", showImage);
    img.addEventListener("error", showPlaceholder);

    if (img.complete) {
      img.naturalWidth > 0 ? showImage() : showPlaceholder();
    }
  });

  // Photo Journal gallery
  if (gallery) {
    const slides = Array.from(
      gallery.querySelectorAll(".gallery-item")
    );

    let currentIndex = 0;
    let autoSlideInterval = null;
    let resumeTimer = null;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchEndX = 0;

    const captions = {
      profile: "Portrait",
      school: "University",
      hobby: "Hobbies",
      technology: "Technology"
    };

    // Only enable automatic movement when the gallery overflows.
    function getMaxScroll() {
      return Math.max(
        0,
        gallery.scrollWidth - gallery.clientWidth
      );
    }

    function updateIndexFromScroll() {
      const maxScroll = getMaxScroll();

      if (maxScroll <= 0) {
        currentIndex = 0;
        return;
      }

      const progress = gallery.scrollLeft / maxScroll;
      currentIndex = Math.round(
        progress * (slides.length - 1)
      );
    }

    function slideTo(index, smooth = true) {
      if (!slides.length) return;

      const maxScroll = getMaxScroll();

      if (maxScroll <= 2) return;

      currentIndex = (index + slides.length) % slides.length;

      const target = slides[currentIndex];

      // Use each slide's actual position so the layout works
      // on both mobile and desktop.
      const targetLeft = Math.min(
        target.offsetLeft - gallery.offsetLeft,
        maxScroll
      );

      gallery.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: smooth && !reducedMotion ? "smooth" : "auto"
      });
    }

    function stopAutoSlide() {
      if (autoSlideInterval) {
        clearInterval(autoSlideInterval);
        autoSlideInterval = null;
      }
      if (resumeTimer) { clearTimeout(resumeTimer); resumeTimer = null; }
    }

    function startAutoSlide() {
      stopAutoSlide();

      if (reducedMotion || slides.length < 2) return;

      autoSlideInterval = setInterval(() => {
        if (
          document.hidden ||
          window.carouselsPaused ||
          lightbox?.classList.contains("open") ||
          getMaxScroll() <= 2
        ) {
          return;
        }

        slideTo(currentIndex + 1);
      }, 3500);
    }

    // Update the current slide after a visitor swipes or scrolls.
    let scrollUpdateTimer;

    gallery.addEventListener("scroll", () => {
      clearTimeout(scrollUpdateTimer);

      scrollUpdateTimer = setTimeout(() => {
        updateIndexFromScroll();
      }, 100);
    }, { passive: true });

    // Manual touch gestures: the browser handles horizontal scrolling.
    gallery.addEventListener("touchstart", (event) => {
      touchStartX = event.changedTouches[0].screenX;
      touchStartY = event.changedTouches[0].screenY;
      stopAutoSlide();
    }, { passive: true });

    gallery.addEventListener("touchend", (event) => {
      touchEndX = event.changedTouches[0].screenX;

      const touchEndY = event.changedTouches[0].screenY;
      const deltaX = touchEndX - touchStartX;
      const deltaY = touchEndY - touchStartY;

      // If the gesture is horizontal, snap to the next/previous card.
      if (
        Math.abs(deltaX) > 45 &&
        Math.abs(deltaX) > Math.abs(deltaY)
      ) {
        slideTo(
          deltaX < 0 ? currentIndex + 1 : currentIndex - 1
        );
      }

      scheduleAutoResume();
    }, { passive: true });

    function scheduleAutoResume() {
      if (resumeTimer) clearTimeout(resumeTimer);
      resumeTimer = setTimeout(startAutoSlide, 1800);
    }

    // Pause automatic movement while the user interacts with the gallery.
    gallery.addEventListener("pointerdown", stopAutoSlide);
    gallery.addEventListener("pointerup", scheduleAutoResume);
    gallery.addEventListener("pointercancel", scheduleAutoResume);
    gallery.addEventListener("wheel", () => { stopAutoSlide(); scheduleAutoResume(); }, { passive: true });
    gallery.addEventListener("mouseenter", stopAutoSlide);
    gallery.addEventListener("mouseleave", scheduleAutoResume);
    gallery.addEventListener("focusin", stopAutoSlide);
    gallery.addEventListener("focusout", scheduleAutoResume);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopAutoSlide();
      } else {
        startAutoSlide();
      }
    });

    // Recalculate positions after orientation or viewport changes.
    window.addEventListener("resize", () => {
      updateIndexFromScroll();
    });

    // Start after images and layout have had time to initialize.
    requestAnimationFrame(() => {
      updateIndexFromScroll();
      startAutoSlide();
    });
  }

  // Favorites carousel: auto-advance, with pause-on-interaction and idle resume.
  if (favoritesCarousel) {
    const cards = Array.from(favoritesCarousel.querySelectorAll(".favorite-card"));
    let index = 0;
    let autoTimer = null;
    let resumeTimer = null;
    let startX = 0;
    let startY = 0;
    let dragging = false;
    let dragStartScroll = 0;

    const maxScroll = () => Math.max(0, favoritesCarousel.scrollWidth - favoritesCarousel.clientWidth);
    const updateIndex = () => {
      if (!cards.length || maxScroll() <= 2) { index = 0; return; }
      const center = favoritesCarousel.scrollLeft + favoritesCarousel.clientWidth * 0.15;
      let closest = 0, distance = Infinity;
      cards.forEach((card, i) => {
        const d = Math.abs(card.offsetLeft - favoritesCarousel.offsetLeft - center);
        if (d < distance) { distance = d; closest = i; }
      });
      index = closest;
    };
    const goTo = (next) => {
      if (!cards.length || maxScroll() <= 2) return;
      index = (next + cards.length) % cards.length;
      const left = Math.min(cards[index].offsetLeft - favoritesCarousel.offsetLeft, maxScroll());
      favoritesCarousel.scrollTo({ left: Math.max(0, left), behavior: reducedMotion ? "auto" : "smooth" });
    };
    const stop = () => {
      if (autoTimer) clearInterval(autoTimer);
      if (resumeTimer) clearTimeout(resumeTimer);
      autoTimer = null; resumeTimer = null;
    };
    const start = () => {
      stop();
      if (reducedMotion || cards.length < 2 || maxScroll() <= 2 || document.hidden) return;
      autoTimer = setInterval(() => {
        if (!document.hidden && !window.carouselsPaused && !favoritesCarousel.matches(":hover") && !favoritesCarousel.contains(document.activeElement)) goTo(index + 1);
      }, 3600);
    };
    const resumeAfterIdle = () => {
      if (resumeTimer) clearTimeout(resumeTimer);
      resumeTimer = setTimeout(start, 2000);
    };
    favoritesCarousel.addEventListener("scroll", () => { updateIndex(); }, { passive: true });
    favoritesCarousel.addEventListener("pointerdown", (event) => {
      stop();
      favoriteDragMoved = false;
      if (event.pointerType === "mouse" && event.button === 0) {
        dragging = true; startX = event.clientX; dragStartScroll = favoritesCarousel.scrollLeft;
      }
    });
    favoritesCarousel.addEventListener("pointermove", (event) => {
      if (!dragging) return;
      const dx = event.clientX - startX;
      // Only treat it as a drag after a small movement, so plain clicks still open cards.
      if (!favoriteDragMoved && Math.abs(dx) > 6) {
        favoriteDragMoved = true;
        favoritesCarousel.classList.add("is-dragging");
      }
      if (favoriteDragMoved) favoritesCarousel.scrollLeft = dragStartScroll - dx;
    });
    const endDrag = () => {
      if (dragging) {
        dragging = false;
        favoritesCarousel.classList.remove("is-dragging");
        updateIndex();
      }
      resumeAfterIdle();
    };
    window.addEventListener("pointerup", () => { if (dragging) endDrag(); });
    favoritesCarousel.addEventListener("pointerup", endDrag);
    favoritesCarousel.addEventListener("pointercancel", endDrag);
    // Let the browser handle touch scrolling natively. We only pause/resume
    // autoplay here so tapping a card never gets mistaken for a drag.
    favoritesCarousel.addEventListener("touchstart", stop, { passive: true });
    favoritesCarousel.addEventListener("touchend", resumeAfterIdle, { passive: true });
    favoritesCarousel.addEventListener("touchcancel", resumeAfterIdle, { passive: true });
    favoritesCarousel.addEventListener("wheel", () => { stop(); resumeAfterIdle(); }, { passive: true });
    favoritesCarousel.addEventListener("mouseenter", stop);
    favoritesCarousel.addEventListener("mouseleave", resumeAfterIdle);
    favoritesCarousel.addEventListener("focusin", stop);
    favoritesCarousel.addEventListener("focusout", resumeAfterIdle);
    document.addEventListener("visibilitychange", () => document.hidden ? stop() : start());
    window.addEventListener("resize", () => { updateIndex(); start(); });
    requestAnimationFrame(() => { updateIndex(); start(); });
  }


  // Favorite details: each card opens an accessible, locally rendered information panel.
  const favoriteModal = document.getElementById("favoriteDetailModal");
  const favoriteTitle = document.getElementById("favoriteDetailTitle");
  const favoriteImage = document.getElementById("favoriteDetailImage");
  const favoriteSummary = document.getElementById("favoriteDetailSummary");
  const favoriteCategory = document.getElementById("favoriteDetailCategory");
  const favoriteFacts = document.getElementById("favoriteDetailFacts");
  const favoriteNote = document.getElementById("favoriteDetailNote");
  let favoriteReturnFocus = null;
  let favoritePageScrollY = 0;

  const favoriteDetails = [
    { title: "Black", category: "Favorite colour", summary: "Black is Henry’s favourite colour. It is achromatic, meaning it is not usually described by a hue in the way colours such as red or blue are.", facts: [["Design and meaning", "Black is often used in design to create contrast, visual emphasis, and a restrained, minimal look. Its meaning can vary by culture and context."], ["Where it works", "On a website, black and near-black tones can help foreground text, images, and accent colours when contrast and readability are handled carefully."]], note: "This card describes the colour generally; the preference itself is personal." },
    { title: "Rice and Beans", category: "Favorite food", summary: "Rice and beans is a meal made by serving rice with cooked beans, either separately or together. Recipes vary across regions and households.", facts: [["Nutrition", "Rice provides carbohydrate, while beans provide plant protein and dietary fibre. Together they can make a filling meal; the overall nutrition depends on portions and additions."], ["Ways to prepare it", "Common accompaniments can include stew, tomato sauce, vegetables, or seasonings, depending on local taste and family tradition."]], note: "The exact recipe and serving style are a matter of personal preference." },
    { title: "Budweiser", category: "Favorite brand", summary: "Budweiser is a beer brand associated with Anheuser-Busch. Beer is an alcoholic beverage made through fermentation; this entry identifies the brand the site owner named as a favourite, without recommending alcohol use.", facts: [["Brand background", "Budweiser is widely known as an American-style lager brand and has been marketed internationally."], ["Important context", "Alcohol can impair judgement and health, and laws set minimum ages for purchase and consumption. This page is informational, not an encouragement to drink."]], note: "Brand details are general background information, not a recommendation to consume alcohol." },
    { title: "Merlin", category: "Favorite television series", summary: "Merlin is a British fantasy-adventure television series produced for the BBC. It reimagines the legends of King Arthur, focusing on a young Merlin and his relationship with Prince Arthur.", facts: [["Release", "The series first aired in 2008 and ran for five series, concluding in 2012."], ["Story themes", "Its fictional story combines magic, friendship, loyalty, destiny, and the challenges of keeping secrets in the kingdom of Camelot."]], note: "The series is a fantasy retelling of legend, not a documentary account of history." },
    { title: "Table Tennis", category: "Favorite sport", summary: "Table tennis is a racket sport in which players hit a lightweight ball over a net on a table. It can be played in singles or doubles.", facts: [["How it is played", "Players alternate shots after the ball bounces on their side. In standard games, a game is normally won by the first side to reach 11 points with at least a two-point lead."], ["Skills involved", "Quick reactions, footwork, spin, placement, timing, and tactical decision-making all matter. The sport has been part of the Olympic programme since 1988."]], note: "Its combination of speed and strategy is one reason many people enjoy the sport." },
    { title: "Pro Evolution Soccer (PES)", category: "Favorite video game series", summary: "Pro Evolution Soccer, commonly called PES, was a football video-game series developed and published by Konami. It became known for its football simulation gameplay and team-versus-team matches.", facts: [["Series history", "The series was released under the Winning Eleven name in some markets. Konami later transitioned its football game brand to eFootball, beginning in 2021."], ["What players do", "Players control teams, build attacks, defend, and compete in matches. Features and licensed teams vary by edition."]], note: "PES refers to the older series; newer Konami football releases use the eFootball name." },
    { title: "FC Barcelona", category: "Favorite football club", summary: "Futbol Club Barcelona, commonly known as FC Barcelona or Barça, is a professional football club based in Barcelona, Catalonia, Spain.", facts: [["Founded", "The club was founded in 1899 by a group led by Joan Gamper."], ["Identity", "Its traditional colours are blue and garnet, reflected in the nickname ‘Blaugrana’. The club plays its home matches in Barcelona and competes in Spanish and European football."], ["Club motto", "‘Més que un club’ is Catalan for ‘More than a club’, a phrase associated with the club’s identity."]], note: "This is club background; season-specific squads and results change over time." },
    { title: "Artificial Intelligence", category: "Favorite technology", summary: "Artificial intelligence (AI) is a field of computing focused on building systems that perform tasks associated with human abilities, such as recognising patterns, understanding language, generating content, and making predictions.", facts: [["How it works", "Many modern AI systems use machine-learning models trained on data to detect patterns and produce outputs. Different systems use different methods and architectures."], ["Uses", "AI can support translation, accessibility, education, software development, research, and image analysis, among other applications."], ["Limitations", "AI can make mistakes, reflect biases in data, or produce confident-sounding but incorrect answers. Important information should be checked."]], note: "AI is a tool; its usefulness depends on the system, task, data, and human judgement involved." },
    { title: "Coding", category: "Favorite activity", summary: "Coding is the process of writing instructions that a computer can execute. It is one way to turn an idea into a website, application, automation, or other digital tool.", facts: [["Common languages", "HTML structures web pages, CSS controls their presentation, and JavaScript adds interactive behaviour. Python is also widely used for automation, data work, and many other tasks."], ["Typical workflow", "Developers break problems into smaller steps, write code, test it, find bugs, and improve the result. Reading documentation and debugging are normal parts of the process."], ["Why it matters", "Coding combines logical thinking, creativity, and iteration to solve practical problems and build digital experiences."]], note: "You do not need to know everything at once; small projects and consistent practice are useful ways to learn." },
    { title: "The Seven Wonders of the World", category: "Travel dream", summary: "Henry’s goal is to visit the Seven Wonders one by one. The phrase can refer to different lists, so this card uses the widely recognised New7Wonders of the World list announced in 2007.", facts: [["The seven sites", "The list includes the Great Wall of China; Petra in Jordan; Christ the Redeemer in Brazil; Machu Picchu in Peru; Chichén Itzá in Mexico; the Colosseum in Italy; and the Taj Mahal in India."], ["A planning idea", "Visiting them would involve international travel across Asia, the Middle East, Europe, and the Americas. Entry rules, opening arrangements, costs, and safety guidance should be checked before each trip."]], note: "This is the modern New7Wonders list, not the ancient list of wonders or UNESCO’s World Heritage list." },
    { title: "‘Love is the Ultimate!’", category: "Personal motto", summary: "‘Love is the Ultimate!’ is the personal motto Henry chose to feature on the website. It expresses the idea that love, care, and compassion can be central values in how people treat one another.", facts: [["Meaning", "As a personal motto, it can be understood as a reminder to value kindness, respect, empathy, and meaningful relationships."], ["Personal interpretation", "A motto does not have one official definition. Its significance comes from the values and actions the person connects with it."]], note: "This is presented as Henry’s personal motto, not as a quotation attributed to another person." },
    { title: "Someone You Loved", category: "Favorite song", summary: "‘Someone You Loved’ is a song by Scottish singer-songwriter Lewis Capaldi. It was released in 2018 and later appeared on his debut album, Divinely Uninspired to a Hellish Extent (2019).", facts: [["Musical style", "The song is a piano-led pop ballad built around a prominent vocal performance and a theme of loss and adjusting to life after an important relationship changes."], ["Recognition", "It became an international hit and reached number one on the UK Singles Chart and the US Billboard Hot 100."]], note: "This summary discusses the song’s background and themes without reproducing its copyrighted lyrics." },
    { title: "Lionel Messi", category: "Favorite football player", summary: "Lionel Andrés Messi is an Argentine footballer widely regarded as one of the most accomplished players in the sport. He is known for close control, dribbling, passing, chance creation, and scoring.", facts: [["Career", "Messi spent much of his early professional career at FC Barcelona, later played for Paris Saint-Germain, and joined Inter Miami in 2023."], ["International achievement", "He captained Argentina to victory at the 2022 FIFA World Cup in Qatar. He has also won multiple Ballon d’Or awards."], ["Playing style", "His game is often associated with quick changes of direction, vision, left-footed finishing, and creating opportunities for teammates."]], note: "Club affiliations and active-season statistics can change; this entry focuses on established career milestones." },
    { title: "Wang Chuqin", category: "Favorite table tennis player", summary: "Wang Chuqin is a Chinese table tennis player who competes internationally in singles, doubles, and team events. He is part of the generation of Chinese players competing at the highest level of the sport.", facts: [["Sport", "Table tennis rewards spin control, quick reactions, precise placement, footwork, and tactical adaptation. Elite players train to manage all of these under intense time pressure."], ["International career", "Wang has won major international titles and represented China in world-level and Olympic competition."]], note: "Tournament rankings and medal totals change over time, so this card avoids presenting a potentially outdated live ranking." },
    { title: "Yuji Nishida", category: "Favorite volleyball player", summary: "Yuji Nishida is a Japanese volleyball player known for playing as an opposite hitter. He is recognised for his powerful attacking and jump serve.", facts: [["Position", "An opposite hitter is often a major scoring option and may attack from the right side of the court. Responsibilities also depend on the team’s rotation and tactics."], ["National team", "Nishida has represented Japan in international volleyball competitions, including the Olympic Games."], ["Skills", "Power, timing, approach footwork, serving technique, and decision-making are important parts of high-level attacking volleyball."]], note: "Team rosters and current club details can change from season to season." },
    { title: "Stephen Curry", category: "Favorite basketball player", summary: "Stephen Curry is an American professional basketball player for the Golden State Warriors in the NBA. He is especially known for his long-range shooting and influence on how teams use the three-point shot.", facts: [["Career", "Curry was selected seventh overall by Golden State in the 2009 NBA Draft and helped the Warriors win multiple NBA championships."], ["Achievements", "He was named NBA Most Valuable Player in 2015 and 2016; his 2015–16 MVP award was unanimous."], ["Playing style", "His shooting range, movement without the ball, quick release, and ability to create space make him a major offensive threat."]], note: "Season statistics and current records change, so this entry focuses on well-established career facts." },
    { title: "Technology", category: "Personal passion", summary: "Technology is Henry’s stated passion: learning how things work, building useful digital projects, and exploring tools that solve problems.", facts: [["A broad field", "Technology includes software, hardware, networks, electronics, data systems, and many other tools and methods developed to address human needs."], ["Building with it", "Projects can begin with a simple idea, then move through planning, prototyping, testing, and refinement. Web development and bots are examples of software projects."], ["Responsible use", "Useful technology should consider reliability, accessibility, privacy, security, and the people who will use it."]], note: "This section reflects the personal interest shared by the site owner, with general context about the field." }
  ];

  function closeFavoriteDetails() {
    if (!favoriteModal || !favoriteModal.classList.contains("open")) return;
    favoriteModal.classList.remove("open");
    favoriteModal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("favorite-detail-open");
    // Restore the exact page position after closing, including on mobile browsers.
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    document.body.style.width = "";
    window.scrollTo(0, favoritePageScrollY);
    if (favoriteImage) favoriteImage.removeAttribute("src");
    if (favoriteReturnFocus && document.contains(favoriteReturnFocus)) {
      favoriteReturnFocus.focus({ preventScroll: true });
    }
  }

  function openFavoriteDetails(card) {
    if (!favoriteModal) return;
    const title = card.querySelector("h3")?.textContent.trim();
    const cardIndex = Array.from(favoritesCarousel.querySelectorAll(".favorite-card")).indexOf(card);
    const data = favoriteDetails[cardIndex];
    const img = card.querySelector("img");
    if (!data || !img) return;
    favoriteReturnFocus = card;
    favoriteTitle.textContent = data.title;
    favoriteCategory.textContent = data.category;
    favoriteSummary.textContent = data.summary;
    favoriteImage.src = img.getAttribute("src");
    favoriteImage.alt = img.alt || data.title;
    favoriteFacts.replaceChildren();
    data.facts.forEach(([heading, description]) => {
      const item = document.createElement("section");
      item.className = "favorite-detail-fact";
      const h3 = document.createElement("h3"); h3.textContent = heading;
      const p = document.createElement("p"); p.textContent = description;
      item.append(h3, p); favoriteFacts.append(item);
    });
    favoriteNote.textContent = data.note;
    favoritePageScrollY = window.scrollY || window.pageYOffset || 0;
    favoriteModal.classList.add("open");
    favoriteModal.setAttribute("aria-hidden", "false");
    // Freeze the background without losing its scroll position. The detail panel
    // itself remains independently scrollable on small screens.
    document.body.classList.add("favorite-detail-open");
    document.body.style.position = "fixed";
    document.body.style.top = `-${favoritePageScrollY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.width = "100%";
    favoriteModal.querySelector(".favorite-detail-close")?.focus({ preventScroll: true });
  }

  if (favoritesCarousel && favoriteModal) {
    favoritesCarousel.querySelectorAll(".favorite-card").forEach((card) => {
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");
      const title = card.querySelector("h3")?.textContent.trim() || "favorite";
      card.setAttribute("aria-label", `Read detailed information about ${title}`);
      card.addEventListener("click", (event) => {
        if (favoriteDragMoved) { favoriteDragMoved = false; return; }
        openFavoriteDetails(card);
      });
      card.addEventListener("keydown", (event) => {
        if (event.target !== card) return;
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openFavoriteDetails(card); }
      });
    });
    favoriteModal.querySelectorAll("[data-favorite-close]").forEach((button) => button.addEventListener("click", closeFavoriteDetails));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && favoriteModal.classList.contains("open")) closeFavoriteDetails();
    });
  }

  // Photo lightbox
  function closeLightbox() {
    if (!lightbox) return;

    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.classList.remove("no-scroll");

    if (lightboxImage) {
      lightboxImage.src = "";
    }
  }

  document.querySelectorAll("[data-gallery]").forEach((item) => {
    item.addEventListener("click", () => {
      const key = item.dataset.gallery;

      const image = document.querySelector(
        `img[data-photo="${key}"].photo-loaded`
      );

      if (!image || !lightbox || !lightboxImage) return;

      lightboxImage.src = image.currentSrc || image.src;
      lightboxImage.alt = image.alt;

      if (lightboxCaption) {
        lightboxCaption.textContent = {
          profile: "Portrait",
          school: "University",
          hobby: "Hobbies",
          technology: "Technology"
        }[key] || "Photo";
      }

      lightbox.classList.add("open");
      lightbox.setAttribute("aria-hidden", "false");
      document.body.classList.add("no-scroll");

      if (lightboxClose) {
        lightboxClose.focus();
      }
    });
  });

  if (lightboxClose) {
    lightboxClose.addEventListener("click", closeLightbox);
  }

  if (lightbox) {
    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) {
        closeLightbox();
      }
    });
  }

  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      lightbox?.classList.contains("open")
    ) {
      closeLightbox();
    }
  });
});
