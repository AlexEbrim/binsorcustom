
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
    var focusables = [];
    var toastTimer = null;
    var detailLoadId = 0;

    var lastFocusedElement = null;
    var lastFocusedCard = null;

    var ENDPOINTS = {
        movies: "/api/movie/by/filtres/0/created/0/" + API_KEY + "/",
        series: "/api/serie/by/filtres/0/created/0/" + API_KEY + "/",
        top: "/api/movie/by/filtres/0/imdb/0/" + API_KEY + "/",
        anime: "/api/movie/by/filtres/3/created/0/" + API_KEY + "/"
    };

    function setHero(media) {
        activeMedia = media;

        var hero = document.getElementById("hero");
        var imageUrl = media.backdrop || media.cover || media.image || "";

        hero.className = "hero fade-out";

        setTimeout(function () {
            document.getElementById("hero-title").textContent = media.title;

            document.getElementById("hero-meta").textContent =
                (media.year ? media.year + "  ·  " : "") +
                (media.imdb > 0 ? "IMDb " + media.imdb.toFixed(1) :
                    (media.type === "serie" ? "سریال" : "فیلم"));

            document.getElementById("hero-description").textContent =
                media.description || "برای دیدن اطلاعات بیشتر، جزئیات این عنوان را باز کنید.";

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
            year: firstValue(raw, ["year", "release_year", "publish_year"], ""),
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

    function loadRow(key, type, elementId, label) {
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
                    openDetail(media);
                });

                row.appendChild(card);
            })(items[i]);
        }

        refreshFocusables();
    }

    function openDetail(media) {
        if (!media) return;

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

        var backButton = document.getElementById("detail-back");

        lastFocusedElement = backButton;
        backButton.focus();
    }

    function closeDetail() {
        detailLoadId++;

        document.getElementById("detail").className = "detail-screen hidden";

        var heroButton = document.getElementById("hero-open");

        if (heroButton) {
            lastFocusedElement = heroButton;
            heroButton.focus();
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

    function refreshFocusables() {
        focusables = [];

        var nodes = document.querySelectorAll(
            ".nav-item, .media-card, .primary-btn, .back-btn"
        );

        for (var i = 0; i < nodes.length; i++) {
            if (nodes[i].offsetWidth && nodes[i].offsetHeight) {
                focusables.push(nodes[i]);
            }
        }
    }

    function rememberFocus(event) {
        var target = event.target;

        if (!target || !target.classList) return;

        if (
            target.classList.contains("media-card") ||
            target.classList.contains("nav-item") ||
            target.classList.contains("primary-btn") ||
            target.classList.contains("back-btn")
        ) {
            lastFocusedElement = target;
        }

        if (target.classList.contains("media-card")) {
            lastFocusedCard = target;
        }
    }

    function getCurrentFocus() {
        var current = document.activeElement;

        if (
            current &&
            current !== document.body &&
            current !== document.documentElement &&
            current.classList
        ) {
            rememberFocus({ target: current });
            return current;
        }

        if (
            lastFocusedElement &&
            document.documentElement.contains(lastFocusedElement) &&
            lastFocusedElement.offsetWidth &&
            lastFocusedElement.offsetHeight
        ) {
            return lastFocusedElement;
        }

        if (
            lastFocusedCard &&
            document.documentElement.contains(lastFocusedCard) &&
            lastFocusedCard.offsetWidth &&
            lastFocusedCard.offsetHeight
        ) {
            return lastFocusedCard;
        }

        return null;
    }

    function moveFocus(key) {
        var current = getCurrentFocus();
        var rowIds = ["movies-row", "series-row", "top-row", "anime-row"];

        function getCards(rowId) {
            var row = document.getElementById(rowId);
            return row ? row.querySelectorAll(".media-card") : [];
        }

        function focusElement(element) {
            if (!element) return;

            var app = document.getElementById("app");
            var appRect = app.getBoundingClientRect();
            var rect = element.getBoundingClientRect();

            if (rect.top < appRect.top) {
                app.scrollTop -= appRect.top - rect.top;
            } else if (rect.bottom > appRect.bottom) {
                app.scrollTop += rect.bottom - appRect.bottom;
            }

            lastFocusedElement = element;

            if (element.classList.contains("media-card")) {
                lastFocusedCard = element;
            }

            element.focus();
        }

        function focusNearestCard(cards, reference) {
            if (!cards || !cards.length) return;

            var referenceRect = reference.getBoundingClientRect();
            var referenceX = referenceRect.left + referenceRect.width / 2;
            var target = null;
            var bestDistance = Infinity;

            for (var i = 0; i < cards.length; i++) {
                var rect = cards[i].getBoundingClientRect();
                var centerX = rect.left + rect.width / 2;
                var distance = Math.abs(centerX - referenceX);

                if (distance < bestDistance) {
                    bestDistance = distance;
                    target = cards[i];
                }
            }

            focusElement(target);
        }

        if (!current) return;

        if (current.id === "hero-open" && key === "down") {
            var firstCards = getCards("movies-row");

            if (firstCards.length) {
                focusElement(firstCards[0]);
            }

            return;
        }

        if (current.classList.contains("media-card")) {
            var row = current.parentNode;
            var rowIndex = rowIds.indexOf(row.id);

            if (rowIndex !== -1) {
                var cards = getCards(row.id);
                var cardIndex = Array.prototype.indexOf.call(cards, current);

                if (key === "left" || key === "right") {
                    var nextIndex = cardIndex + (key === "left" ? 1 : -1);

                    if (cards[nextIndex]) {
                        focusElement(cards[nextIndex]);
                    }

                    return;
                }

                if (key === "up" || key === "down") {
                    var step = key === "down" ? 1 : -1;

                    for (
                        var targetRow = rowIndex + step;
                        targetRow >= 0 && targetRow < rowIds.length;
                        targetRow += step
                    ) {
                        var targetCards = getCards(rowIds[targetRow]);

                        if (targetCards.length) {
                            focusNearestCard(targetCards, current);
                            return;
                        }
                    }

                    if (key === "up" && rowIndex === 0) {
                        focusElement(document.getElementById("hero-open"));
                    }

                    return;
                }
            }
        }

        refreshFocusables();

        var rect = current.getBoundingClientRect();
        var best = null;
        var bestScore = Infinity;

        for (var i = 0; i < focusables.length; i++) {
            var candidate = focusables[i];

            if (candidate === current) continue;

            var r = candidate.getBoundingClientRect();

            var dx = (r.left + r.width / 2) - (rect.left + rect.width / 2);
            var dy = (r.top + r.height / 2) - (rect.top + rect.height / 2);

            var valid =
                (key === "left" && dx < -5) ||
                (key === "right" && dx > 5) ||
                (key === "up" && dy < -5) ||
                (key === "down" && dy > 5);

            if (!valid) continue;

            var primary = (key === "left" || key === "right")
                ? Math.abs(dx) : Math.abs(dy);

            var secondary = (key === "left" || key === "right")
                ? Math.abs(dy) : Math.abs(dx);

            var score = primary + secondary * 2.4;

            if (score < bestScore) {
                bestScore = score;
                best = candidate;
            }
        }

        if (best) {
            focusElement(best);
        }
    }
    function getKeyTarget(target) {
    while (target && target !== document) {
        if (
            target.classList &&
            (
                target.classList.contains("media-card") ||
                target.classList.contains("nav-item") ||
                target.classList.contains("primary-btn") ||
                target.classList.contains("back-btn")
            )
        ) {
            return target;
        }

        target = target.parentNode;
    }

    return null;
}
    function handleKey(event) {
        var key = event.key;
        var code = event.keyCode || event.which;

        if (key === "ArrowLeft" || code === 37) {
            event.preventDefault();
            event.stopPropagation();
            moveFocus("left");
            return;
        }

        if (key === "ArrowRight" || code === 39) {
            event.preventDefault();
            event.stopPropagation();
            moveFocus("right");
            return;
        }

        if (key === "ArrowUp" || code === 38) {
            event.preventDefault();
            event.stopPropagation();
            moveFocus("up");
            return;
        }

        if (key === "ArrowDown" || code === 40) {
            event.preventDefault();
            event.stopPropagation();
            moveFocus("down");
            return;
        }

        var detail = document.getElementById("detail");
        var detailIsOpen = detail.className.indexOf("hidden") < 0;

        if (
            key === "Escape" ||
            key === "Back" ||
            key === "Backspace" ||
            code === 10009 ||
            code === 461
        ) {
            if (detailIsOpen) {
                event.preventDefault();
                event.stopPropagation();
                closeDetail();
            }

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

            var focused = getKeyTarget(event.target) || getCurrentFocus();

            if (!focused) return;

            if (
                focused.classList.contains("media-card") &&
                focused._bisnorMedia
            ) {
                openDetail(focused._bisnorMedia);
                return;
            }

            if (focused.id === "hero-open") {
                if (activeMedia) {
                    openDetail(activeMedia);
                }

                return;
            }

            if (focused.id === "detail-back") {
                closeDetail();
                return;
            }

            if (focused.classList.contains("nav-item")) {
                focused.click();
            }
        }
    }

    document.addEventListener("focusin", rememberFocus, true);
    document.addEventListener("keydown", handleKey, true);

    document.getElementById("hero-open").addEventListener("click", function () {
        if (activeMedia) {
            openDetail(activeMedia);
        } else {
            showToast("هنوز عنوانی برای نمایش وجود ندارد.");
        }
    });

    document.getElementById("detail-back").addEventListener("click", closeDetail);

    var nav = document.querySelectorAll(".nav-item");

    for (var n = 0; n < nav.length; n++) {
        nav[n].addEventListener("click", function () {
            var target = this.getAttribute("data-action");

            var map = {
                home: "hero",
                movies: "movies-row",
                series: "series-row",
                anime: "anime-row"
            };

            var el = document.getElementById(map[target] || "hero");

            if (el) {
                el.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }

            for (var j = 0; j < nav.length; j++) {
                nav[j].className = "nav-item";
            }

            this.className = "nav-item focused";
        });
    }

    window.addEventListener("load", function () {
        refreshFocusables();

        var firstNav = document.querySelector(".nav-item");

        if (firstNav) {
            lastFocusedElement = firstNav;
            firstNav.focus();
        }

        loadRow("movies", "movie", "movies-row", "فیلم");
        loadRow("series", "serie", "series-row", "سریال");
        loadRow("top", "movie", "top-row", "برترین");
        loadRow("anime", "movie", "anime-row", "انیمیشن");
    });

})();
