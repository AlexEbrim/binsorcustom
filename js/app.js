
(function () {
    "use strict";

    var API_KEY = "4F5A9C3D9A86FA54EACEDDD635185";

    var API_SERVERS = [
        "https://bisnor-pwa.drive-storage-hnn.workers.dev",
        "https://server-hi-speed-iran.info",
        "https://hostinnegar.com",
        "https://windowsdiba.info"
    ];

    var activeMedia = null;
    var toastTimer = null;
    var detailLoadId = 0;

    var selectedElement = null;
    var previousElement = null;
    var detailIsOpen = false;

    var ENDPOINTS = {
        movies: "/api/movie/by/filtres/0/created/0/" + API_KEY + "/",
        series: "/api/serie/by/filtres/0/created/0/" + API_KEY + "/",
        top: "/api/movie/by/filtres/0/imdb/0/" + API_KEY + "/",
        anime: "/api/movie/by/filtres/3/created/0/" + API_KEY + "/"
    };

    var ROW_IDS = [
        "movies-row",
        "series-row",
        "top-row",
        "anime-row"
    ];

    function setHero(media) {
        activeMedia = media;

        var hero = document.getElementById("hero");
        var imageUrl = media.backdrop || media.cover || media.image || "";

        hero.className = "hero fade-out";

        setTimeout(function () {
            document.getElementById("hero-title").textContent = media.title;

            document.getElementById("hero-meta").textContent =
                (media.year ? media.year + "  ·  " : "") +
                (media.imdb > 0
                    ? "IMDb " + media.imdb.toFixed(1)
                    : (media.type === "serie" ? "سریال" : "فیلم"));

            document.getElementById("hero-description").textContent =
                media.description ||
                "برای دیدن اطلاعات بیشتر، جزئیات این عنوان را باز کنید.";

            if (imageUrl) {
                var safeUrl = imageUrl.replace(/'/g, "%27");

                hero.style.backgroundImage =
                    "linear-gradient(90deg, rgba(8,8,8,.92) 0%, rgba(8,8,8,.55) 45%, rgba(8,8,8,.08) 100%), url('" +
                    safeUrl + "')";
            } else {
                hero.style.backgroundImage =
                    "linear-gradient(135deg, #242424, #080808)";
            }

            hero.className = "hero";
        }, 450);
    }

    function request(url, done) {
        var xhr = new XMLHttpRequest();

        xhr.open("GET", url, true);
        xhr.timeout = 14000;

        xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4) return;

            if (xhr.status >= 200 && xhr.status < 300) {
                try {
                    done(null, JSON.parse(xhr.responseText));
                } catch (e) {
                    done(new Error("پاسخ API قابل‌خواندن نیست"));
                }
            } else {
                done(new Error("HTTP " + xhr.status));
            }
        };

        xhr.ontimeout = function () {
            done(new Error("مهلت اتصال تمام شد"));
        };

        xhr.onerror = function () {
            done(new Error("خطای ارتباط با سرور"));
        };

        xhr.send();
    }

    function fetchEndpoint(path, done) {
        var index = 0;

        function next(lastError) {
            if (index >= API_SERVERS.length) {
                done(lastError || new Error("همه سرورها در دسترس نیستند"));
                return;
            }

            var base = API_SERVERS[index++];

            request(base + path, function (err, data) {
                if (err) {
                    next(err);
                } else {
                    done(null, data);
                }
            });
        }

        next(null);
    }

    function firstValue(obj, keys, fallback) {
        for (var i = 0; i < keys.length; i++) {
            if (
                obj[keys[i]] !== undefined &&
                obj[keys[i]] !== null &&
                obj[keys[i]] !== ""
            ) {
                return obj[keys[i]];
            }
        }

        return fallback;
    }

    function cleanMedia(raw, type) {
        if (!raw || typeof raw !== "object") return null;

        var title = String(
            firstValue(raw, ["title", "name", "fa_title"], "")
        ).trim();

        if (!title) return null;

        var image = firstValue(
            raw,
            ["image", "poster", "poster_url", "thumbnail"],
            ""
        );

        var cover = firstValue(
            raw,
            ["cover", "cover_url"],
            ""
        );

        var backdrop = firstValue(
            raw,
            [
                "backdrop",
                "backdrop_url",
                "backdrop_image",
                "banner",
                "banner_url",
                "background",
                "background_url",
                "landscape",
                "landscape_url",
                "large_image",
                "big_image"
            ],
            ""
        );

        var score = parseFloat(
            firstValue(raw, ["imdb", "imdb_rating", "rating"], 0)
        ) || 0;

        return {
            id: firstValue(raw, ["id", "movie_id", "serie_id"], title),
            type: type,
            title: title,
            description: String(
                firstValue(raw, ["description", "summary", "story"], "")
            ),
            year: firstValue(
                raw,
                ["year", "release_year", "publish_year"],
                ""
            ),
            imdb: score,
            image: String(image || ""),
            cover: String(cover || ""),
            backdrop: String(backdrop || "")
        };
    }

    function normalizeList(raw, type) {
        var list = raw;

        if (raw && !Array.isArray(raw)) {
            list = firstValue(
                raw,
                ["data", "results", "items", "movies", "series"],
                []
            );
        }

        if (!Array.isArray(list)) return [];

        var result = [];

        for (var i = 0; i < list.length; i++) {
            var item = cleanMedia(list[i], type);

            if (item) result.push(item);
        }

        return result;
    }

    function loadRow(key, type, elementId) {
        fetchEndpoint(ENDPOINTS[key], function (err, raw) {
            var items = err ? [] : normalizeList(raw, type);

            renderRow(elementId, items);

            if (key === "movies" && items.length) {
                setHero(items[0]);
            }

            if (err) {
                console.log("[Bisnor TV] " + key + ": " + err.message);
            }
        });
    }

    function renderRow(elementId, items) {
        var row = document.getElementById(elementId);

        row.innerHTML = "";

        if (!items.length) {
            row.innerHTML = '<div class="empty">محتوایی دریافت نشد.</div>';
            return;
        }

        for (var i = 0; i < items.length; i++) {
            (function (media) {
                var card = document.createElement("button");

                card.className = "media-card";
                card.type = "button";
                card.setAttribute("data-media-id", String(media.id));
                card.setAttribute("aria-label", media.title);
                card._bisnorMedia = media;

                var img = document.createElement("img");

                img.alt = "";
                img.src = media.image || media.cover || media.backdrop || "";

                img.onerror = function () {
                    img.style.display = "none";

                    var fallback = document.createElement("div");

                    fallback.className = "poster-fallback";
                    fallback.textContent = media.title;

                    card.insertBefore(fallback, card.firstChild);
                };

                var gradient = document.createElement("span");
                gradient.className = "card-gradient";

                var title = document.createElement("span");
                title.className = "card-title";
                title.textContent = media.title;

                card.appendChild(img);
                card.appendChild(gradient);
                card.appendChild(title);

                if (media.imdb > 0) {
                    var rating = document.createElement("span");

                    rating.className = "rating";
                    rating.textContent = "★ " + media.imdb.toFixed(1);

                    card.appendChild(rating);
                }

                card.addEventListener("click", function () {
                    selectElement(card);
                    openDetail(media);
                });

                row.appendChild(card);
            })(items[i]);
        }
    }

    function selectElement(element) {
        if (!element) return;

        if (selectedElement) {
            selectedElement.classList.remove("remote-selected");
        }

        selectedElement = element;
        selectedElement.classList.add("remote-selected");

        scrollSelectedIntoView(element);
    }

    function scrollSelectedIntoView(element) {
        var app = document.getElementById("app");

        if (!app || !element) return;

        var appRect = app.getBoundingClientRect();
        var elementRect = element.getBoundingClientRect();

        if (elementRect.top < appRect.top) {
            app.scrollTop -= appRect.top - elementRect.top + 18;
        } else if (elementRect.bottom > appRect.bottom) {
            app.scrollTop += elementRect.bottom - appRect.bottom + 18;
        }

        if (element.classList.contains("media-card")) {
            var row = element.parentNode;
            var rowRect = row.getBoundingClientRect();
            var cardRect = element.getBoundingClientRect();

            if (cardRect.left < rowRect.left) {
                row.scrollLeft -= rowRect.left - cardRect.left + 18;
            } else if (cardRect.right > rowRect.right) {
                row.scrollLeft += cardRect.right - rowRect.right + 18;
            }
        }
    }

    function getCards(rowId) {
        var row = document.getElementById(rowId);

        return row ? row.querySelectorAll(".media-card") : [];
    }

    function getNearestCard(cards, reference) {
        if (!cards || !cards.length || !reference) return null;

        var referenceRect = reference.getBoundingClientRect();
        var referenceX = referenceRect.left + referenceRect.width / 2;

        var nearest = null;
        var bestDistance = Infinity;

        for (var i = 0; i < cards.length; i++) {
            var rect = cards[i].getBoundingClientRect();
            var centerX = rect.left + rect.width / 2;
            var distance = Math.abs(centerX - referenceX);

            if (distance < bestDistance) {
                bestDistance = distance;
                nearest = cards[i];
            }
        }

        return nearest;
    }

    function getRowIndex(element) {
        if (!element || !element.parentNode) return -1;

        return ROW_IDS.indexOf(element.parentNode.id);
    }

    function moveVerticalFromCard(direction) {
        var rowIndex = getRowIndex(selectedElement);

        if (rowIndex < 0) return;

        var step = direction === "down" ? 1 : -1;

        for (
            var targetIndex = rowIndex + step;
            targetIndex >= 0 && targetIndex < ROW_IDS.length;
            targetIndex += step
        ) {
            var cards = getCards(ROW_IDS[targetIndex]);

            if (cards.length) {
                var nearest = getNearestCard(cards, selectedElement);

                if (nearest) {
                    selectElement(nearest);
                }

                return;
            }
        }

        if (direction === "up" && rowIndex === 0) {
            selectElement(document.getElementById("hero-open"));
        }
    }

    function moveHorizontalFromCard(direction) {
        var row = selectedElement.parentNode;
        var cards = row.querySelectorAll(".media-card");
        var index = Array.prototype.indexOf.call(cards, selectedElement);

        // در چیدمان RTL، کارت بعدی در جهت چپ قرار دارد.
        var nextIndex = index + (direction === "left" ? 1 : -1);

        if (cards[nextIndex]) {
            selectElement(cards[nextIndex]);
        }
    }

    function getNavItems() {
        return document.querySelectorAll(".nav-item");
    }

    function moveHorizontalFromNav(direction) {
        var nav = getNavItems();
        var index = Array.prototype.indexOf.call(nav, selectedElement);

        var nextIndex = index + (direction === "left" ? 1 : -1);

        if (nav[nextIndex]) {
            selectElement(nav[nextIndex]);
        }
    }

    function activateNav(element) {
        if (!element) return;

        var target = element.getAttribute("data-action");

        var map = {
            home: "hero",
            movies: "movies-row",
            series: "series-row",
            anime: "anime-row"
        };

        var targetElement = document.getElementById(map[target] || "hero");

        if (targetElement) {
            var app = document.getElementById("app");
            var appRect = app.getBoundingClientRect();
            var targetRect = targetElement.getBoundingClientRect();

            app.scrollTop += targetRect.top - appRect.top;
        }

        var nav = getNavItems();

        for (var i = 0; i < nav.length; i++) {
            nav[i].classList.remove("focused");
        }

        element.classList.add("focused");
        selectElement(element);
    }

    function moveFromNav(direction) {
        if (direction === "left" || direction === "right") {
            moveHorizontalFromNav(direction);
            return;
        }

        if (direction === "up") return;

        var action = selectedElement.getAttribute("data-action");

        if (action === "home") {
            selectElement(document.getElementById("hero-open"));
            return;
        }

        var rowMap = {
            movies: "movies-row",
            series: "series-row",
            anime: "anime-row"
        };

        var rowId = rowMap[action];

        if (rowId) {
            var cards = getCards(rowId);

            if (cards.length) {
                selectElement(cards[0]);
            }
        }
    }

    function moveSelection(direction) {
        if (!selectedElement || detailIsOpen) return;

        if (selectedElement.classList.contains("nav-item")) {
            moveFromNav(direction);
            return;
        }

        if (selectedElement.id === "hero-open") {
            if (direction === "down") {
                var firstCards = getCards("movies-row");

                if (firstCards.length) {
                    selectElement(firstCards[0]);
                }
            } else if (direction === "up") {
                var homeNav = document.querySelector(
                    '.nav-item[data-action="home"]'
                );

                if (homeNav) selectElement(homeNav);
            }

            return;
        }

        if (selectedElement.classList.contains("media-card")) {
            if (direction === "left" || direction === "right") {
                moveHorizontalFromCard(direction);
            } else {
                moveVerticalFromCard(direction);
            }
        }
    }

    function openDetail(media) {
        if (!media) return;

        if (!detailIsOpen) {
            previousElement = selectedElement;
        }

        activeMedia = media;

        var detail = document.getElementById("detail");
        var backdrop = detail.querySelector(".detail-backdrop");
        var imageUrl = media.backdrop || media.cover || media.image || "";

        detailLoadId++;

        document.getElementById("detail-title").textContent = media.title;

        document.getElementById("detail-type").textContent =
            media.type === "serie" ? "سریال" : "فیلم";

        document.getElementById("detail-meta").textContent =
            (media.year ? media.year + "  ·  " : "") +
            (media.imdb > 0 ? "IMDb " + media.imdb.toFixed(1) : "");

        document.getElementById("detail-description").textContent =
            media.description || "توضیحی برای این عنوان ثبت نشده است.";

        backdrop.style.backgroundImage = imageUrl
            ? "url('" + imageUrl.replace(/'/g, "%27") + "')"
            : "linear-gradient(135deg, #242424, #080808)";

        detail.className = "detail-screen";
        detailIsOpen = true;

        selectElement(document.getElementById("detail-back"));
    }

    function closeDetail() {
        if (!detailIsOpen) return;

        detailLoadId++;

        document.getElementById("detail").className = "detail-screen hidden";

        detailIsOpen = false;

        var restoreElement = previousElement;

        previousElement = null;

        if (
            restoreElement &&
            document.documentElement.contains(restoreElement)
        ) {
            selectElement(restoreElement);
        } else {
            var heroButton = document.getElementById("hero-open");

            if (heroButton) selectElement(heroButton);
        }
    }

    function showToast(message) {
        var el = document.getElementById("toast");

        el.textContent = message;
        el.className = "toast show";

        if (toastTimer) clearTimeout(toastTimer);

        toastTimer = setTimeout(function () {
            el.className = "toast";
        }, 2200);
    }

    function activateSelected() {
        if (!selectedElement) return;

        if (detailIsOpen) {
            if (selectedElement.id === "detail-back") {
                closeDetail();
            }

            return;
        }

        if (
            selectedElement.classList.contains("media-card") &&
            selectedElement._bisnorMedia
        ) {
            openDetail(selectedElement._bisnorMedia);
            return;
        }

        if (selectedElement.id === "hero-open") {
            if (activeMedia) {
                openDetail(activeMedia);
            } else {
                showToast("هنوز عنوانی برای نمایش وجود ندارد.");
            }

            return;
        }

        if (selectedElement.classList.contains("nav-item")) {
            activateNav(selectedElement);
        }
    }

    function handleKey(event) {
        var key = event.key || "";
        var code = event.keyCode || event.which;

        if (
            key === "ArrowLeft" ||
            code === 37
        ) {
            event.preventDefault();
            event.stopPropagation();
            moveSelection("left");
            return;
        }

        if (
            key === "ArrowRight" ||
            code === 39
        ) {
            event.preventDefault();
            event.stopPropagation();
            moveSelection("right");
            return;
        }

        if (
            key === "ArrowUp" ||
            code === 38
        ) {
            event.preventDefault();
            event.stopPropagation();
            moveSelection("up");
            return;
        }

        if (
            key === "ArrowDown" ||
            code === 40
        ) {
            event.preventDefault();
            event.stopPropagation();
            moveSelection("down");
            return;
        }

        if (
            key === "Enter" ||
            key === "Accept" ||
            key === "Select" ||
            code === 13 ||
            code === 23
        ) {
            event.preventDefault();
            event.stopPropagation();

            if (event.repeat) return;

            activateSelected();
            return;
        }

        if (
            key === "Escape" ||
            key === "Back" ||
            key === "Backspace" ||
            code === 10009 ||
            code === 461 ||
            code === 27 ||
            code === 8
        ) {
            if (detailIsOpen) {
                event.preventDefault();
                event.stopPropagation();
                closeDetail();
            }

            return;
        }
    }

    function initialize() {
        var heroButton = document.getElementById("hero-open");
        var backButton = document.getElementById("detail-back");
        var nav = getNavItems();

        document.addEventListener("keydown", handleKey, true);

        heroButton.addEventListener("click", function () {
            if (activeMedia) {
                openDetail(activeMedia);
            } else {
                showToast("هنوز عنوانی برای نمایش وجود ندارد.");
            }
        });

        backButton.addEventListener("click", closeDetail);

        for (var i = 0; i < nav.length; i++) {
            nav[i].addEventListener("click", function () {
                activateNav(this);
            });
        }

        if (nav.length) {
            selectElement(nav[0]);
        }

        loadRow("movies", "movie", "movies-row");
        loadRow("series", "serie", "series-row");
        loadRow("top", "movie", "top-row");
        loadRow("anime", "movie", "anime-row");
    }

    window.addEventListener("load", initialize);

})();
