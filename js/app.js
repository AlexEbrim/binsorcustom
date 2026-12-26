var dataWorker = null;
var workerJobs = {};
var workerJobId = 0;

try {
    dataWorker = new Worker("js/data-worker.js");

    dataWorker.onmessage = function (event) {
        var message = event.data;
        var job = workerJobs[message.id];

        if (!job) return;

        delete workerJobs[message.id];

        if (message.error) {
            job.done(new Error(message.error));
        } else {
            job.done(null, message.result);
        }
    };

    dataWorker.onerror = function (error) {
        console.log("[Bisnor TV] Worker error: " + error.message);

        dataWorker = null;

        for (var id in workerJobs) {
            if (workerJobs.hasOwnProperty(id)) {
                var job = workerJobs[id];
                delete workerJobs[id];
                job.done(new Error("Worker unavailable"));
            }
        }
    };
} catch (e) {
    console.log("[Bisnor TV] Worker unavailable: " + e.message);
}

(function () {
    "use strict";

    var API_KEY = "4F5A9C3D9A86FA54EACEDDD635185";

    var API_SERVERS = [
        "http://138.124.53.174",
    ];

    var ENDPOINTS = {
        movies: "/api/movie/by/filtres/0/created/0/" + API_KEY + "/",
        series: "/api/serie/by/filtres/0/created/0/" + API_KEY + "/",
        top: "/api/movie/by/filtres/0/imdb/0/" + API_KEY + "/",
        anime: "/api/movie/by/filtres/3/created/0/" + API_KEY + "/",
    };

    var ROWS = [
        {
            key: "recent",
            type: "movie",
            listId: "recent-list",
            sectionId: "recent-section",
        },
        {
            key: "movies",
            type: "movie",
            listId: "movies-list",
            sectionId: "movies-section",
        },
        {
            key: "series",
            type: "serie",
            listId: "series-list",
            sectionId: "series-section",
        },
        { key: "top", type: "movie", listId: "top-list", sectionId: "top-section" },
        {
            key: "anime",
            type: "movie",
            listId: "anime-list",
            sectionId: "anime-section",
        },
    ];
    var playerPaused = false;
    var playerSourceUrl = "";
    var playerPausedPosition = 0;
    var playerSavedDuration = 0;
    var playerControlsFocus = false;
    var playerCaptions = [];
var playerSubtitleData = [];
var selectedSubtitleIndex = -1;
var subtitleMenuOpen = false;
var subtitleOverlayTimer = null;
var avplaySubtitleHideTimer = null;
    var playerControlIndex = 0;
    var status = document.getElementById("status");
    var details = document.getElementById("details");
    var returnToSearch = false;
    var detailTitle = document.getElementById("detail-title");
    var detailDescription = document.getElementById("detail-description");
    var detailPoster = document.getElementById("detail-poster");
    var detailBackdrop = document.getElementById("detail-backdrop");
    var detailYear = document.getElementById("detail-year");
    var detailGenre = document.getElementById("detail-genre");
    var detailRating = document.getElementById("detail-rating");
    var detailLabel = document.getElementById("detail-label");
    var seriesSelector = document.getElementById("series-selector");
    var seasonList = document.getElementById("season-list");
    var episodeList = document.getElementById("episode-list");
    var searchOpenButton = document.getElementById("search-open");
    var searchScreen = document.getElementById("search-screen");
    var searchForm = document.getElementById("search-form");
    var searchInput = document.getElementById("search-input");
    var searchStatus = document.getElementById("search-status");
    var searchResultsContainer = document.getElementById("search-results");
    var playerCaptions = [];
var playerSubtitleData = [];
var selectedSubtitleIndex = -1;
var subtitleOverlayTimer = null;
    var seekHoldTimer = null;
    var seekHoldDirection = 0;
    var seekTargetTime = 0;
    var searchOpen = false;
    var searchRequest = null;
    var searchRequestId = 0;
    var searchServerOffset = 0;
    var searchResults = [];
    var selectedSearchIndex = 0;
    var searchFocusArea = "input";
    var heroActionSelected = 0;
    var movieQualitySelector = document.getElementById("movie-quality-selector");
    var movieQualityList = document.getElementById("movie-quality-list");
    var movieSources = [];
    var selectedMovieQualityIndex = 0;
    var continueButton = document.getElementById("continue-button");
    var recentStorageKey = "bisnor-tv-recently-played";
    var currentPlaybackMedia = null;
    var lastProgressSavedTime = 0;
    var seriesSeasons = [];
    var selectedSeasonIndex = 0;
    var selectedQualityIndex = 0;
    var qualityList = document.getElementById("quality-list");
    var hero = document.getElementById("hero");
    var heroContent = document.getElementById("hero-content");
    var heroTitle = document.getElementById("hero-title");
    var heroDescription = document.getElementById("hero-description");
    var heroMeta = document.getElementById("hero-meta");
    var heroOpen = document.getElementById("hero-open");
    var backButton = document.getElementById("back-button");
    var detailScrollTimer = null;
    var dataByRow = {
        recent: [],
        movies: [],
        series: [],
        top: [],
        anime: [],
    };
    var lastFocusedCard = null;
    var selectedRow = 0;
    var selected = 0;
    var heroSelected = false;
    var detailOpen = false;
    var recentDeleteFocused = false;
    var activeMedia = null;
    var playerOpen = false;
    var playerEngine = "";
    var hlsPlayer = null;
    var detailButtonSelected = 0;
    var seekHoldDuration = 0;
    var detailFocusArea = "buttons";
    var selectedEpisodeIndex = 0;
    var playerPlaying = false;
    var heroMedia = null;
    continueButton.disabled = true;
    continueButton.style.opacity = "0.5";
    function updateDetailsSelection() {
        var hasContinue = continueButton.style.display !== "none";

        continueButton.classList.toggle(
            "active",
            detailFocusArea === "buttons" && hasContinue && detailButtonSelected === 0
        );

        backButton.classList.toggle(
            "active",
            detailFocusArea === "buttons" &&
            (!hasContinue || detailButtonSelected === 1)
        );

        var detailInfo = document.querySelector(".detail-info");
        if (!detailInfo) return;

        if (detailScrollTimer) {
            clearTimeout(detailScrollTimer);
        }

        detailScrollTimer = setTimeout(function () {
            if (!detailOpen) return;

            var focusedItem = null;

            if (detailFocusArea === "buttons") {
                focusedItem = hasContinue && detailButtonSelected === 0
                    ? continueButton
                    : backButton;
            } else if (detailFocusArea === "seasons") {
                focusedItem = seasonList.querySelector(".selector-item.focused");
            } else if (detailFocusArea === "qualities") {
                focusedItem = qualityList.querySelector(".selector-item.focused");
            } else if (detailFocusArea === "episodes") {
                focusedItem = episodeList.querySelector(".selector-item.focused");
            } else if (detailFocusArea === "movie-qualities") {
                focusedItem = movieQualityList.querySelector(".selector-item.focused");
            }

            if (!focusedItem) return;

            var containerRect = detailInfo.getBoundingClientRect();
            var itemRect = focusedItem.getBoundingClientRect();

            var visibleTop = containerRect.top + detailInfo.clientTop + 18;
            var visibleBottom = containerRect.top + detailInfo.clientTop +
                detailInfo.clientHeight - 18;

            if (itemRect.top < visibleTop) {
                detailInfo.scrollTop -= visibleTop - itemRect.top;
            } else if (itemRect.bottom > visibleBottom) {
                detailInfo.scrollTop += itemRect.bottom - visibleBottom;
            }
        }, 0);
    }

    function moveEpisodeSelection(direction) {
        var items = episodeList.querySelectorAll(".selector-item");
        var currentItem = items[selectedEpisodeIndex];

        if (!currentItem) return false;

        var currentRect = currentItem.getBoundingClientRect();
        var currentX = currentRect.left + currentRect.width / 2;
        var currentY = currentRect.top + currentRect.height / 2;

        var bestIndex = -1;
        var bestScore = Infinity;

        for (var i = 0; i < items.length; i++) {
            if (i === selectedEpisodeIndex) continue;

            var rect = items[i].getBoundingClientRect();
            var x = rect.left + rect.width / 2;
            var y = rect.top + rect.height / 2;

            var dx = x - currentX;
            var dy = y - currentY;
            var primary;
            var secondary;

            if (direction === "up") {
                if (dy >= -5) continue;
                primary = Math.abs(dy);
                secondary = Math.abs(dx);
            } else if (direction === "down") {
                if (dy <= 5) continue;
                primary = Math.abs(dy);
                secondary = Math.abs(dx);
            } else {
                continue;
            }

            var score = primary + secondary * 2;

            if (score < bestScore) {
                bestScore = score;
                bestIndex = i;
            }
        }

        if (bestIndex === -1) return false;

        selectedEpisodeIndex = bestIndex;
        updateSeriesFocus();

        return true;
    }
    function moveSelectorGridSelection(list, selectedIndex, direction) {
        var items = list.querySelectorAll(".selector-item");
        var currentItem = items[selectedIndex];

        if (!currentItem) return false;

        var currentRect = currentItem.getBoundingClientRect();
        var currentX = currentRect.left + currentRect.width / 2;
        var currentY = currentRect.top + currentRect.height / 2;

        var bestIndex = -1;
        var bestScore = Infinity;

        for (var i = 0; i < items.length; i++) {
            if (i === selectedIndex) continue;

            var rect = items[i].getBoundingClientRect();
            var x = rect.left + rect.width / 2;
            var y = rect.top + rect.height / 2;

            var dx = x - currentX;
            var dy = y - currentY;

            if (direction === "up" && dy >= -5) continue;
            if (direction === "down" && dy <= 5) continue;

            var primary = Math.abs(dy);
            var secondary = Math.abs(dx);
            var score = primary + secondary * 2;

            if (score < bestScore) {
                bestScore = score;
                bestIndex = i;
            }
        }

        return bestIndex;
    }
    function firstValue(obj, keys, fallback) {
        if (!obj || typeof obj !== "object") return fallback;

        for (var i = 0; i < keys.length; i++) {
            var value = obj[keys[i]];

            if (value !== undefined && value !== null && value !== "") {
                return value;
            }
        }

        return fallback;
    }

    function valueText(value) {
        if (value === undefined || value === null) return "";

        if (Object.prototype.toString.call(value) === "[object Array]") {
            var parts = [];

            for (var i = 0; i < value.length; i++) {
                var item = value[i];

                if (item && typeof item === "object") {
                    item = firstValue(item, ["name", "title", "label"], "");
                }

                if (item !== "") parts.push(String(item));
            }

            return parts.join("، ");
        }

        if (typeof value === "object") {
            return String(firstValue(value, ["name", "title", "label"], ""));
        }

        return String(value);
    }

    function getImage(value) {
        var result = valueText(value);

        if (!result) return "";

        if (result.indexOf("//") === 0) {
            result = "https:" + result;
        }

        return result;
    }

    function extractArray(data) {
        if (Object.prototype.toString.call(data) === "[object Array]") {
            return data;
        }

        if (!data || typeof data !== "object") {
            return [];
        }

        var keys = ["data", "results", "items", "movies", "series"];

        for (var i = 0; i < keys.length; i++) {
            if (data[keys[i]] !== undefined) {
                var found = extractArray(data[keys[i]]);

                if (found.length) return found;
            }
        }

        return [];
    }

    function normalizeListAsync(raw, type, done) {
        if (dataWorker) {
            var id = ++workerJobId;

            workerJobs[id] = {
                done: function (error, result) {
                    if (error) {
                        console.log(
                            "[Bisnor TV] Worker processing error: " + error.message,
                        );
                        done([]);
                    } else {
                        done(result);
                    }
                },
            };

            try {
                dataWorker.postMessage({
                    id: id,
                    type: type,
                    raw: typeof raw === "string" ? raw : JSON.stringify(raw || []),
                });
            } catch (e) {
                delete workerJobs[id];
                console.log("[Bisnor TV] Worker send error: " + e.message);
                normalizeListFallback(raw, type, done);
            }

            return;
        }

        normalizeListFallback(raw, type, done);
    }

    function cleanMedia(raw, type) {
        if (!raw || typeof raw !== "object") return null;

        var title = valueText(firstValue(raw, ["title", "name", "fa_title"], ""));

        if (!title) return null;

        var score =
            parseFloat(
                valueText(firstValue(raw, ["imdb", "imdb_rating", "rating"], 0)),
            ) || 0;

        var mediaType = String(raw.type || type || "movie").toLowerCase();

        return {
            id: firstValue(raw, ["id", "movie_id", "serie_id"], title),

            type: mediaType === "serie" ? "serie" : "movie",

            title: title,

            description: valueText(
                firstValue(raw, ["description", "summary", "story"], ""),
            ),

            year: valueText(
                firstValue(raw, ["year", "release_year", "publish_year"], ""),
            ),

            genre: valueText(
                firstValue(raw, ["genre", "genres", "category", "categories"], ""),
            ),

            imdb: score,

            image: getImage(
                firstValue(raw, ["image", "poster", "poster_url", "thumbnail"], ""),
            ),

            cover: getImage(firstValue(raw, ["cover", "cover_url"], "")),

            backdrop: getImage(
                firstValue(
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
                        "big_image",
                    ],
                    "",
                ),
            ),

            sources:
                Object.prototype.toString.call(raw.sources) === "[object Array]"
                    ? raw.sources
                    : [],
        };
    }

    function normalizeListFallback(raw, type, done) {
        var source;

        try {
            source = extractArray(
                typeof raw === "string" ? JSON.parse(raw || "[]") : raw,
            );
        } catch (e) {
            done([]);
            return;
        }

        var result = [];
        var index = 0;

        function processBatch() {
            var end = Math.min(index + 10, source.length);

            while (index < end) {
                var media = cleanMedia(source[index], type);
                if (media) result.push(media);
                index++;
            }

            if (index < source.length) {
                setTimeout(processBatch, 16);
            } else {
                done(result);
            }
        }

        processBatch();
    }

    function request(url, done) {
        var xhr = new XMLHttpRequest();
        var finished = false;

        function finish(error, data) {
            if (finished) return;
            finished = true;
            done(error, data);
        }

        xhr.open("GET", url, true);
        xhr.setRequestHeader("Accept", "application/json");
        xhr.timeout = 4000;

        xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4) return;

            if (xhr.status >= 200 && xhr.status < 300) {
                finish(null, xhr.responseText);
            } else {
                var error = new Error("HTTP " + xhr.status);
                error.status = xhr.status;
                finish(error);
            }
        };

        xhr.onerror = function () {
            var error = new Error("خطای ارتباط با سرور");
            error.status = 0;
            finish(error);
        };

        xhr.ontimeout = function () {
            var error = new Error("مهلت اتصال تمام شد");
            error.status = 0;
            finish(error);
        };

        xhr.send();
    }

    function fetchEndpoint(path, done) {
        var maxAttempts = Math.max(5, API_SERVERS.length);
        var attempt = 0;
        var lastError = null;

        function tryNext() {
            if (attempt >= maxAttempts) {
                done(lastError || new Error("همه سرورها در دسترس نیستند"));
                return;
            }

            var server = API_SERVERS[attempt % API_SERVERS.length];
            attempt++;

            request(server + path, function (error, data) {
                if (!error) {
                    done(null, data);
                    return;
                }

                lastError = error;

                var status = error.status || 0;
                var retryable =
                    status === 0 ||
                    status === 429 ||
                    status >= 500;

                if (!retryable || attempt >= maxAttempts) {
                    done(error);
                    return;
                }

                setTimeout(tryNext, 500);
            });
        }

        tryNext();
    }

    function currentList() {
        return dataByRow[ROWS[selectedRow].key] || [];
    }

    function currentMedia() {
        var list = currentList();
        return list[selected] || null;
    }


    function continueWatching() {
        if (!activeMedia || continueButton.disabled) return;

        var latestItems = loadRecentMedia();
        var mediaId = String(activeMedia.id || activeMedia.title);
        var mediaType = activeMedia.type === "serie" ? "serie" : "movie";

        for (var i = 0; i < latestItems.length; i++) {
            var item = latestItems[i];

            if (
                String(item.id || item.title) === mediaId &&
                item.type === mediaType
            ) {
                activeMedia.position = item.position || 0;
                activeMedia.duration = item.duration || 0;
                activeMedia.lastSeasonTitle = item.lastSeasonTitle || "";
                activeMedia.lastQualityTitle = item.lastQualityTitle || "";
                activeMedia.lastEpisodeTitle = item.lastEpisodeTitle || "";
                activeMedia.lastEpisodeIndex = item.lastEpisodeIndex || 0;
                break;
            }
        }

        var position = activeMedia.position || 0;
        var duration = activeMedia.duration || 0;

        if (duration > 0 && position >= duration - 10000) {
            position = 0;
        }

        var position = activeMedia.position || 0;
        var duration = activeMedia.duration || 0;

        if (duration > 0 && position >= duration - 10000) {
            position = 0;
        }

        if (activeMedia.type === "serie") {
            var savedSeasonIndex = 0;

            for (var s = 0; s < seriesSeasons.length; s++) {
                if (seriesSeasons[s].title === activeMedia.lastSeasonTitle) {
                    savedSeasonIndex = s;
                    break;
                }
            }

            var season = seriesSeasons[savedSeasonIndex];

            if (!season || !season.qualities.length) {
                alert("فصل ذخیره‌شده پیدا نشد.");
                return;
            }

            // کیفیت فعلی انتخاب‌شده را نگه می‌داریم.
            var currentSeason = seriesSeasons[selectedSeasonIndex];
            var currentQuality = currentSeason &&
                currentSeason.qualities[selectedQualityIndex];

            var qualityIndex = -1;

            // کیفیت انتخاب‌شده را در فصل قسمت قبلی پیدا می‌کنیم.
            if (currentQuality) {
                for (var q = 0; q < season.qualities.length; q++) {
                    if (season.qualities[q].title === currentQuality.title) {
                        qualityIndex = q;
                        break;
                    }
                }
            }

            // اگر کیفیت انتخاب‌شده پیدا نشد، کیفیت قبلی را استفاده می‌کنیم.
            if (qualityIndex === -1) {
                for (var q = 0; q < season.qualities.length; q++) {
                    if (season.qualities[q].title === activeMedia.lastQualityTitle) {
                        qualityIndex = q;
                        break;
                    }
                }
            }

            if (qualityIndex === -1) {
                qualityIndex = Math.min(selectedQualityIndex, season.qualities.length - 1);
            }

            var quality = season.qualities[qualityIndex];
            var episodeIndex = -1;

            // قسمت آخرین پخش را در کیفیت جدید پیدا می‌کنیم.
            if (activeMedia.lastEpisodeTitle) {
                for (var e = 0; e < quality.episodes.length; e++) {
                    if (quality.episodes[e].title === activeMedia.lastEpisodeTitle) {
                        episodeIndex = e;
                        break;
                    }
                }
            }

            // اگر عنوان قسمت متفاوت بود، از اندیس ذخیره‌شده استفاده می‌کنیم.
            if (episodeIndex === -1) {
                episodeIndex = Math.min(
                    Number(activeMedia.lastEpisodeIndex) || 0,
                    Math.max(0, quality.episodes.length - 1)
                );
            }

            var episode = quality.episodes[episodeIndex];

            if (!episode || !episode.sources || !episode.sources.length) {
                alert("لینک قسمت ذخیره‌شده در این کیفیت موجود نیست.");
                return;
            }

            // اندیس‌های پخش را روی قسمت قبلی و کیفیت جدید تنظیم می‌کنیم.
            selectedSeasonIndex = savedSeasonIndex;
            selectedQualityIndex = qualityIndex;
            selectedEpisodeIndex = episodeIndex;

            var episodeMedia = {
                title: activeMedia.title + " - " + (episode.title || ""),
                sources: episode.sources
            };

            playMedia(episodeMedia, true, null, position);
            return;
        }

        var source = movieSources[selectedMovieQualityIndex];

        if (!source || !source.url) {
            alert("کیفیت ذخیره‌شده در دسترس نیست.");
            return;
        }

        playMedia(activeMedia, false, source, position);
    }


    function showBanner(media, animate) {
        if (!media) return;

        activeMedia = media;
        heroMedia = media;
        updateDetailsSelection();
        function update() {
            heroTitle.textContent = media.title;

            heroDescription.textContent =
                media.description ||
                "برای مشاهده جزئیات این عنوان، دکمه OK را فشار دهید.";

            heroMeta.textContent =
                (media.year ? media.year + "  ·  " : "") +
                (media.imdb > 0
                    ? "IMDb " + media.imdb.toFixed(1)
                    : media.type === "serie"
                        ? "سریال"
                        : "فیلم");

            var image = media.backdrop || media.cover || media.image;

            var heroBackground = image
                ? "url('" + image.replace(/'/g, "%27") + "')"
                : "linear-gradient(110deg,#29364e,#111827)";

            hero.style.backgroundImage = heroBackground;
            hero.style.setProperty("--hero-image", heroBackground);

            heroContent.classList.remove("fade-out");
        }

        if (animate) {
            heroContent.classList.add("fade-out");

            setTimeout(function () {
                update();
            }, 450);
        } else {
            update();
        }
    }

    function loadRecentMedia() {
        try {
            var raw = localStorage.getItem(recentStorageKey);
            var items = raw ? JSON.parse(raw) : [];

            if (Object.prototype.toString.call(items) !== "[object Array]") {
                return [];
            }

            return items.slice(0, 10);
        } catch (e) {
            console.log("[Bisnor TV] Recent history error: " + e.message);
            return [];
        }
    }

    function saveRecentMedia(items) {
        try {
            localStorage.setItem(
                recentStorageKey,
                JSON.stringify(items.slice(0, 10))
            );
        } catch (e) {
            console.log("[Bisnor TV] Save history error: " + e.message);
        }
    }

    function deleteRecentMedia(index) {
        var items = loadRecentMedia();

        if (index < 0 || index >= items.length) return;

        items.splice(index, 1);

        saveRecentMedia(items);
        dataByRow.recent = items;
        recentDeleteFocused = false;

        if (selected >= items.length) {
            selected = Math.max(0, items.length - 1);
        }

        if (!items.length) {
            selectedRow = 1;
            selected = 0;

            renderRow(0, function () {
                if (dataByRow.movies.length) {
                    selectNearestInRow(1);
                } else {
                    updateSelection();
                }

                updateStatus();
            });

            return;
        }

        renderRow(0, function () {
            updateSelection();
            updateStatus();
        });
    }

    function rememberRecentMedia(media) {
        if (!media || !media.title) return;

        var items = loadRecentMedia();
        var type = media.type === "serie" ? "serie" : "movie";
        var id = String(media.id || media.title);
        var previous = null;

        for (var i = 0; i < items.length; i++) {
            if (
                String(items[i].id || items[i].title) === id &&
                items[i].type === type
            ) {
                previous = items[i];
                break;
            }
        }

        items = items.filter(function (item) {
            return !(
                String(item.id || item.title) === id &&
                item.type === type
            );
        });

        var entry = {
            id: media.id || media.title,
            type: type,
            title: media.title || (previous && previous.title) || "",
            description: media.description || (previous && previous.description) || "",
            year: media.year || (previous && previous.year) || "",
            genre: media.genre || (previous && previous.genre) || "",
            imdb: media.imdb || (previous && previous.imdb) || 0,
            image: media.image || (previous && previous.image) || "",
            cover: media.cover || (previous && previous.cover) || "",
            backdrop: media.backdrop || (previous && previous.backdrop) || "",
            sources: type === "movie"
                ? (media.sources && media.sources.length
                    ? media.sources
                    : (previous && previous.sources) || [])
                : [],
            position: previous ? previous.position || 0 : 0,
            duration: previous ? previous.duration || 0 : 0,
            lastQualityLabel: previous ? previous.lastQualityLabel || "" : "",
            lastSeasonTitle: previous ? previous.lastSeasonTitle || "" : "",
            lastQualityTitle: previous ? previous.lastQualityTitle || "" : "",
            lastEpisodeTitle: previous ? previous.lastEpisodeTitle || "" : "",
            lastEpisodeIndex: previous ? previous.lastEpisodeIndex || 0 : 0
        };

        items.unshift(entry);
        items = items.slice(0, 10);

        saveRecentMedia(items);

        dataByRow.recent = items;

        renderRow(0, function () {
            updateSelection();
            updateStatus();
        });
    }


    function savePlaybackProgress(position, duration) {
        if (!currentPlaybackMedia) return;

        var media = currentPlaybackMedia;
        var items = loadRecentMedia();
        var type = media.type === "serie" ? "serie" : "movie";
        var id = String(media.id || media.title);

        var entry = null;

        for (var i = 0; i < items.length; i++) {
            if (
                String(items[i].id || items[i].title) === id &&
                items[i].type === type
            ) {
                entry = items[i];
                break;
            }
        }

        if (!entry) {
            rememberRecentMedia(media);
            items = loadRecentMedia();

            for (var j = 0; j < items.length; j++) {
                if (
                    String(items[j].id || items[j].title) === id &&
                    items[j].type === type
                ) {
                    entry = items[j];
                    break;
                }
            }
        }

        if (!entry) return;

        entry.position = Math.max(0, position || 0);
        entry.duration = Math.max(0, duration || 0);

        if (type === "serie" && seriesSeasons[selectedSeasonIndex]) {
            var season = seriesSeasons[selectedSeasonIndex];
            var quality = season.qualities[selectedQualityIndex];
            var episode = quality && quality.episodes[selectedEpisodeIndex];

            entry.lastSeasonTitle = season.title;
            entry.lastQualityTitle = quality ? quality.title : "";
            entry.lastEpisodeTitle = episode ? episode.title || "" : "";
            entry.lastEpisodeIndex = selectedEpisodeIndex;
        }

        if (type === "movie" && movieSources[selectedMovieQualityIndex]) {
            entry.lastQualityLabel = getMovieQualityLabel(
                movieSources[selectedMovieQualityIndex]
            );
        }

        saveRecentMedia(items);

        dataByRow.recent = items;
    }

    function renderRow(rowIndex, done) {
        var config = ROWS[rowIndex];
        var container = document.getElementById(config.listId);
        var items = dataByRow[config.key] || [];

        var index = 0;
        var batchSize = 8;

        container.innerHTML = "";

        if (!items.length) {
            if (config.key === "recent") {
                var section = document.getElementById(config.sectionId);
                if (section) section.style.display = "none";
            } else {
                var empty = document.createElement("div");
                empty.className = "card";
                empty.textContent = "محتوایی دریافت نشد.";
                empty.style.flexBasis = "260px";
                empty.style.height = "100px";
                container.appendChild(empty);
            }

            if (done) done();
            return;
        }

        var section = document.getElementById(config.sectionId);
        if (section) section.style.display = "";

        function renderBatch() {
            var end = Math.min(index + batchSize, items.length);

            while (index < end) {
                var i = index++;
                var media = items[i];
                var card = document.createElement("div");

                card.className = "card";
                card.setAttribute("data-index", i);
                card.textContent = media.title;

                if (config.key === "recent") {
                    var deleteButton = document.createElement("button");

                    deleteButton.type = "button";
                    deleteButton.className = "recent-delete-button";
                    deleteButton.setAttribute("aria-label", "حذف از لیست");

                    deleteButton.addEventListener("click", function (event) {
                        event.stopPropagation();
                        deleteRecentMedia(i);
                    });

                    card.appendChild(deleteButton);
                }

                var poster = media.image || media.cover || media.backdrop;

                if (poster) {
                    card.style.backgroundImage =
                        "linear-gradient(to top,rgba(0, 0, 0, 0.24),rgba(0,0,0,.05)),url('" +
                        poster.replace(/'/g, "%27") +
                        "')";
                }

                if (media.imdb > 0) {
                    var rating = document.createElement("div");

                    rating.className = "card-rating";
                    rating.textContent = "★ " + media.imdb.toFixed(1);

                    card.appendChild(rating);
                }

                container.appendChild(card);
            }

            if (index < items.length) {
                setTimeout(renderBatch, 0);
            } else {
                if (done) done();
            }
        }

        renderBatch();
    }

    function loadHome() {
        dataByRow.recent = loadRecentMedia();

        status.textContent = "در حال دریافت فیلم‌ها و سریال‌ها...";

        renderRow(0, function () {
            updateSelection();
            updateStatus();
        });

        var pending = 4;
        var heroShown = false;

        function finishRow(key, raw, type, error) {
            normalizeListAsync(raw, type, function (list) {
                dataByRow[key] = list;

                if (key === "movies" && !heroShown && list.length) {
                    heroShown = true;

                    var randomIndex = Math.floor(
                        Math.random() * list.length
                    );

                    showBanner(list[randomIndex], false);
                }

                if (error) {
                    console.log(
                        "[Bisnor TV] " + key + ": " + error.message
                    );
                }

                pending--;

                if (pending !== 0) return;

                var rowIndex = 1;

                function renderNext() {
                    if (rowIndex >= ROWS.length) {
                        selectedRow = dataByRow.recent.length ? 0 : 1;
                        selected = 0;
                        heroSelected = true;

                        updateSelection();
                        updateStatus();
                        return;
                    }

                    var currentIndex = rowIndex++;

                    renderRow(currentIndex, renderNext);
                }

                renderNext();
            });
        }

        function loadEndpoint(key, type) {
            fetchEndpoint(ENDPOINTS[key], function (error, raw) {
                finishRow(
                    key,
                    error ? "[]" : raw,
                    type,
                    error
                );
            });
        }

        loadEndpoint("movies", "movie");
        loadEndpoint("series", "serie");
        loadEndpoint("top", "movie");
        loadEndpoint("anime", "movie");
    }

    function openSearch() {
        searchOpen = true;
        searchFocusArea = "input";
        selectedSearchIndex = 0;
        searchResults = [];

        document.getElementById("app").style.display = "none";
        searchScreen.style.display = "block";

        searchInput.value = "";
        searchInput.blur();

        searchResultsContainer.innerHTML = "";
        searchStatus.textContent = "نام فیلم یا سریال را جست‌وجو کنید.";
    }

    function closeSearch(keepState) {
        searchOpen = false;
        searchRequestId++;

        if (searchRequest) {
            searchRequest.abort();
            searchRequest = null;
        }

        searchScreen.style.display = "none";
        document.getElementById("app").style.display = "block";

        if (!keepState) {
            searchResults = [];
            selectedSearchIndex = 0;
            searchResultsContainer.innerHTML = "";
            returnToSearch = false;
        }

        updateSelection();
    }

    function fetchSearchEndpoint(path, done) {
        var maxAttempts = API_SERVERS.length;
        var attempt = 0;
        var lastError = null;
        var currentXhr = null;
        var retryTimer = null;
        var cancelled = false;

        if (!maxAttempts) {
            done(new Error("هیچ سروری برای جست‌وجو وجود ندارد"));
            return { abort: function () { } };
        }

        var startIndex = searchServerOffset % maxAttempts;
        searchServerOffset++;

        function abort() {
            cancelled = true;

            if (retryTimer) {
                clearTimeout(retryTimer);
                retryTimer = null;
            }

            if (currentXhr) {
                currentXhr.abort();
                currentXhr = null;
            }
        }

        function tryNext() {
            if (cancelled) return;

            if (attempt >= maxAttempts) {
                done(lastError || new Error("همه سرورهای جست‌وجو ناموفق بودند"));
                return;
            }

            var serverIndex = (startIndex + attempt) % maxAttempts;
            var server = API_SERVERS[serverIndex];
            var xhr = new XMLHttpRequest();
            var finished = false;

            attempt++;
            currentXhr = xhr;

            function finish(error, data) {
                if (finished || cancelled) return;

                finished = true;
                currentXhr = null;

                if (!error) {
                    done(null, data);
                    return;
                }

                lastError = error;

                console.log(
                    "[Bisnor Search] Server failed:",
                    server,
                    error.message
                );

                var status = error.status || 0;
                var retryable =
                    status === 0 ||
                    status === 404 ||
                    status === 408 ||
                    status === 429 ||
                    status >= 500;

                if (!retryable || attempt >= maxAttempts) {
                    done(error);
                    return;
                }

                retryTimer = setTimeout(function () {
                    retryTimer = null;
                    tryNext();
                }, 300);
            }

            xhr.open("GET", server + path, true);
            xhr.setRequestHeader("Accept", "application/json");
            xhr.timeout = 5000;

            xhr.onreadystatechange = function () {
                if (xhr.readyState !== 4) return;

                if (xhr.status >= 200 && xhr.status < 300) {
                    finish(null, xhr.responseText);
                } else {
                    var error = new Error("HTTP " + xhr.status);
                    error.status = xhr.status;
                    finish(error);
                }
            };

            xhr.onerror = function () {
                var error = new Error("خطای ارتباط با سرور");
                error.status = 0;
                finish(error);
            };

            xhr.ontimeout = function () {
                var error = new Error("مهلت اتصال تمام شد");
                error.status = 0;
                finish(error);
            };

            xhr.onabort = function () { };

            xhr.send();
        }

        tryNext();

        return { abort: abort };
    }

    function searchMedia(query) {
        query = String(query || "").trim();

        if (!query) {
            searchStatus.textContent = "عبارت جست‌وجو را وارد کنید.";
            return;
        }

        if (
            searchRequest &&
            searchRequest.query === query
        ) {
            return;
        }

        if (searchRequest) {
            searchRequest.abort();
            searchRequest = null;
        }

        var requestId = ++searchRequestId;

        searchFocusArea = "input";
        searchResults = [];
        selectedSearchIndex = 0;

        searchResultsContainer.innerHTML = "";
        searchStatus.textContent = "در حال جست‌وجو...";

        var endpoint =
            "/api/search/" + encodeURIComponent(query) + "/" + API_KEY + "/";

        searchRequest = fetchSearchEndpoint(endpoint, function (error, raw) {
            if (requestId !== searchRequestId || !searchOpen) return;

            searchRequest = null;

            if (error) {
                searchStatus.textContent = "جست‌وجو ناموفق بود. دوباره تلاش کنید.";
                console.log("[Bisnor TV] Search error: " + error.message);
                return;
            }

            var response = raw;

            if (typeof response === "string") {
                try {
                    response = JSON.parse(response);
                } catch (e) {
                    searchStatus.textContent = "پاسخ جست‌وجو نامعتبر است.";
                    return;
                }
            }

            var posters =
                response && Array.isArray(response.posters)
                    ? response.posters
                    : [];

            normalizeListAsync(posters, "movie", function (list) {
                if (requestId !== searchRequestId || !searchOpen) return;

                searchResults = list;
                selectedSearchIndex = 0;
                searchFocusArea = list.length ? "results" : "input";

                if (list.length) {
                    searchInput.blur();
                }

                renderSearchResults();

                searchStatus.textContent = list.length
                    ? list.length + " نتیجه پیدا شد."
                    : "نتیجه‌ای پیدا نشد.";
            });
        });

        searchRequest.query = query;
    }

    function renderSearchResults() {
        searchResultsContainer.innerHTML = "";

        if (!searchResults.length) return;

        for (var i = 0; i < searchResults.length; i++) {
            (function (index) {
                var media = searchResults[index];
                var card = document.createElement("div");

                card.className = "card";
                card.setAttribute("data-index", index);
                card.textContent = media.title;

                var poster = media.image || media.cover || media.backdrop;

                if (poster) {
                    card.style.backgroundImage =
                        "linear-gradient(to top,rgba(0,0,0,.24),rgba(0,0,0,.05)),url('" +
                        poster.replace(/'/g, "%27") +
                        "')";
                }

                if (media.imdb > 0) {
                    var rating = document.createElement("div");

                    rating.className = "card-rating";
                    rating.textContent = "★ " + media.imdb.toFixed(1);

                    card.appendChild(rating);
                }

                card.addEventListener("click", function () {
                    openSearchResult(index);
                });

                searchResultsContainer.appendChild(card);
            })(i);
        }

        updateSearchSelection();
    }

    function updateSearchSelection() {
        var cards = searchResultsContainer.querySelectorAll(".card");

        for (var i = 0; i < cards.length; i++) {
            cards[i].classList.toggle("active", i === selectedSearchIndex);
        }

        var selectedCard = cards[selectedSearchIndex];

        if (!selectedCard) return;

        var containerRect = searchScreen.getBoundingClientRect();
        var cardRect = selectedCard.getBoundingClientRect();
        var bottomSpace = 55;
        var topSpace = 30;

        if (cardRect.bottom > containerRect.bottom - bottomSpace) {
            searchScreen.scrollTop +=
                cardRect.bottom - (containerRect.bottom - bottomSpace);
        } else if (cardRect.top < containerRect.top + topSpace) {
            searchScreen.scrollTop -= containerRect.top + topSpace - cardRect.top;
        }

        var maxScroll = searchScreen.scrollHeight - searchScreen.clientHeight;

        if (searchScreen.scrollTop > maxScroll) {
            searchScreen.scrollTop = Math.max(0, maxScroll);
        }
    }

    function openSearchResult(index) {
        var media = searchResults[index];

        if (!media) return;

        returnToSearch = true;
        closeSearch(true);
        openDetails(media);
    }

    searchForm.addEventListener("submit", function (event) {
        event.preventDefault();
        searchMedia(searchInput.value);
    });

    searchOpenButton.addEventListener("click", function () {
        openSearch();
    });

    function updateStatus() {
        var total = 0;

        for (var i = 0; i < ROWS.length; i++) {
            total += dataByRow[ROWS[i].key].length;
        }

        if (total) {
            status.style.display = "none";
        } else {
            status.style.display = "block";
            status.textContent = "در حال دریافت اطلاعات از سرورهای بیسنور...";
        }
    }

    function getActiveVideo() {
        return document.getElementById("html-player");
    }

    function getPlayerCurrentTime() {
        try {
            if (playerEngine === "html5" || playerEngine === "hls") {
                var video = getActiveVideo();
                return video ? Math.floor((video.currentTime || 0) * 1000) : 0;
            }

            if (playerEngine === "avplay" && window.webapis && webapis.avplay) {
                return webapis.avplay.getCurrentTime() || 0;
            }
        } catch (e) {
            console.log("[Bisnor Player] Current time error:", e.message);
        }

        return 0;
    }

    function getPlayerDuration() {
        try {
            if (playerEngine === "html5" || playerEngine === "hls") {
                var video = getActiveVideo();

                if (video && isFinite(video.duration) && video.duration > 0) {
                    return Math.floor(video.duration * 1000);
                }

                return 0;
            }

            if (playerEngine === "avplay" && window.webapis && webapis.avplay) {
                return webapis.avplay.getDuration() || 0;
            }
        } catch (e) {
            console.log("[Bisnor Player] Duration error:", e.message);
        }

        return 0;
    }

    function seekPlayerTo(milliseconds) {
        try {
            if (playerEngine === "html5" || playerEngine === "hls") {
                var video = getActiveVideo();

                if (video) {
                    video.currentTime = Math.max(0, milliseconds / 1000);
                }

                return;
            }

            if (playerEngine === "avplay" && window.webapis && webapis.avplay) {
                webapis.avplay.seekTo(milliseconds, function () { }, function (error) {
                    console.log("[Bisnor Player] Seek error:", error);
                });
            }
        } catch (e) {
            console.log("[Bisnor Player] Seek error:", e.message);
        }
    }

    function formatPlayerTime(milliseconds) {
        var totalSeconds = Math.floor(milliseconds / 1000);

        var hours = Math.floor(totalSeconds / 3600);
        var minutes = Math.floor((totalSeconds % 3600) / 60);
        var seconds = totalSeconds % 60;

        function pad(value) {
            return value < 10 ? "0" + value : String(value);
        }

        if (hours > 0) {
            return pad(hours) + ":" + pad(minutes) + ":" + pad(seconds);
        }

        return pad(minutes) + ":" + pad(seconds);
    }

    function updatePlayerSeekbar(currentTime) {
        try {
            var duration = getPlayerDuration();

            if (!duration || duration <= 0) return;

            if (seekHoldTimer) {
                currentTime = seekTargetTime;
            }

            currentTime = Math.max(0, Math.min(duration, currentTime));

            var progress = (currentTime / duration) * 100;

            document.getElementById("player-seekbar-progress").style.width =
                progress + "%";

            document.getElementById("player-current-time").textContent =
                formatPlayerTime(currentTime);

            document.getElementById("player-duration").textContent =
                formatPlayerTime(duration);
        } catch (e) {
            console.log("[Bisnor TV] Seekbar error:", e.message);
        }
    }


function registerAvPlaySubtitleTracks() {
    if (
        playerEngine !== "avplay" ||
        !playerOpen ||
        !window.webapis ||
        !webapis.avplay
    ) {
        return;
    }

    try {
        var tracks = webapis.avplay.getTotalTrackInfo() || [];
        var defaultTrackIndex = -1;

        for (var i = 0; i < tracks.length; i++) {
            var track = tracks[i];

            if (!track || String(track.type).toUpperCase() !== "TEXT") {
                continue;
            }

            var extra = track.extra_info || {};

            if (typeof extra === "string") {
                try {
                    extra = JSON.parse(extra);
                } catch (e) {
                    extra = {};
                }
            }

            var language = extra.track_lang ||
                extra.language ||
                extra.lang ||
                "";

            var label = extra.track_name ||
                extra.name ||
                extra.label ||
                language ||
                ("Subtitle " + (i + 1));

            var existing = false;

            for (var j = 0; j < playerCaptions.length; j++) {
                if (
                    playerCaptions[j].isAvplayTrack &&
                    playerCaptions[j].avplayTrackIndex === track.index
                ) {
                    existing = true;
                    break;
                }
            }

            if (existing) continue;

            var caption = {
                label: label,
                lang: language,
                isAvplayTrack: true,
                avplayTrackIndex: track.index,
                default: false
            };

            playerCaptions.push(caption);

            playerSubtitleData.push({
                caption: caption,
                cues: [],
                activeCueIndex: -1
            });

            if (defaultTrackIndex < 0) {
                defaultTrackIndex = playerCaptions.length - 1;
            }
        }

        if (selectedSubtitleIndex < 0 && defaultTrackIndex >= 0) {
            setSubtitleTrack(defaultTrackIndex);
        }

        updateSubtitleButton();

        if (subtitleMenuOpen) {
            renderSubtitleMenu();
        }

        console.log("[Bisnor AVPlay] Available tracks:", tracks);

    } catch (e) {
        console.log("[Bisnor AVPlay] Track detection error:", e.message);
    }
}


    function stopAvPlayback() {
        if (!window.webapis || !webapis.avplay) return;

        try {
            var state = webapis.avplay.getState();

            if (state !== "NONE") {
                webapis.avplay.stop();
                webapis.avplay.close();
            }
        } catch (e) {
            console.log("[Bisnor AVPlay] Cleanup:", e.message);
        }
    }

    function registerHlsSubtitleTracks(tracks) {
    if (!tracks || !tracks.length || !playerOpen || !hlsPlayer) return;

    playerCaptions = [];
    playerSubtitleData = [];

    var defaultTrackIndex = -1;

    for (var i = 0; i < tracks.length; i++) {
        var track = tracks[i];

        if (!track) continue;

        var caption = {
            label: track.name || track.lang || ("Subtitle " + (i + 1)),
            lang: track.lang || "",
            isHlsTrack: true,
            hlsTrackId: track.id,
            default: track.default === true
        };

        playerCaptions.push(caption);
        playerSubtitleData.push({
            caption: caption,
            cues: [],
            activeCueIndex: -1
        });

        if (caption.default && defaultTrackIndex < 0) {
            defaultTrackIndex = playerCaptions.length - 1;
        }
    }

    if (!playerCaptions.length) return;

    selectedSubtitleIndex =
        defaultTrackIndex >= 0 ? defaultTrackIndex : 0;

    hlsPlayer.subtitleTrack =
        playerCaptions[selectedSubtitleIndex].hlsTrackId;

    if (!subtitleOverlayTimer) {
        subtitleOverlayTimer = setInterval(function () {
            if (!playerOpen || playerEngine !== "hls") return;

            updateSubtitleOverlay(
                getPlayerCurrentTime() / 1000
            );
        }, 200);
    }

    console.log("[Bisnor HLS] Subtitle tracks:", playerCaptions);
}

function updateSubtitleOverlay(timeSeconds) {
    var overlay = document.getElementById("player-subtitle-overlay");

    if (!overlay) return;

    if (selectedSubtitleIndex < 0) {
        overlay.textContent = "";
        overlay.style.display = "none";
        return;
    }

    var data = playerSubtitleData[selectedSubtitleIndex];

    if (!data || !data.cues) {
        overlay.textContent = "";
        overlay.style.display = "none";
        return;
    }

    var activeCue = -1;

    for (var i = 0; i < data.cues.length; i++) {
        var cue = data.cues[i];

        if (
            timeSeconds >= cue.start &&
            timeSeconds < cue.end
        ) {
            activeCue = i;
            break;
        }
    }

    if (data.activeCueIndex === activeCue) return;

    data.activeCueIndex = activeCue;

    if (activeCue < 0) {
        overlay.textContent = "";
        overlay.style.display = "none";
        return;
    }

    var label = String(
        data.caption.label || data.caption.lang || ""
    ).toUpperCase();

    overlay.style.direction =
        label.indexOf("EN") === 0 ? "ltr" : "rtl";

    overlay.textContent = data.cues[activeCue].text;
    overlay.style.display = "block";
}

function handleHlsSubtitleCues(data) {
    if (
        !playerOpen ||
        playerEngine !== "hls" ||
        !data ||
        data.type !== "subtitles" ||
        !data.cues
    ) {
        return;
    }

    var trackIndex = -1;

    if (data.track === "default") {
        for (var i = 0; i < playerCaptions.length; i++) {
            if (playerCaptions[i].default) {
                trackIndex = i;
                break;
            }
        }
    } else {
        var match = String(data.track).match(/^subtitles(\d+)$/);

        if (match) {
            var hlsTrackId = parseInt(match[1], 10);

            for (var j = 0; j < playerCaptions.length; j++) {
                if (playerCaptions[j].hlsTrackId === hlsTrackId) {
                    trackIndex = j;
                    break;
                }
            }
        }
    }

    if (trackIndex < 0) return;

    var subtitleData = playerSubtitleData[trackIndex];

    if (!subtitleData) return;

    for (var k = 0; k < data.cues.length; k++) {
        var cue = data.cues[k];

        if (!cue || !cue.text) continue;

        subtitleData.cues.push({
            start: cue.startTime,
            end: cue.endTime,
            text: cue.text
        });
    }

    subtitleData.cues.sort(function (a, b) {
        return a.start - b.start;
    });

    updateSubtitleOverlay(
        getPlayerCurrentTime() / 1000
    );
}
function getSubtitleDisplayName(caption) {
    var values = [
        caption.label,
        caption.lang
    ];

    for (var i = 0; i < values.length; i++) {
        var label = String(values[i] || "").trim().toUpperCase();

        if (
            label === "UN" ||
            label === "PE" ||
            label === "PER" ||
            label === "FA" ||
            label === "FAR" ||
            label === "FAS" ||
            label === "FA-IR" ||
            label.indexOf("FA-") === 0
        ) {
            return "فارسی";
        }
    }

    var fallback = caption.label || caption.lang || "Subtitle";
    return fallback;
}

function updateSubtitleButton() {
    
}

function registerHlsSubtitleTracks(tracks) {
    if (!tracks || !playerOpen) return;

    playerCaptions = [];
    playerSubtitleData = [];
    selectedSubtitleIndex = -1;

    var defaultTrackIndex = -1;

    for (var i = 0; i < tracks.length; i++) {
        var track = tracks[i];

        if (!track) continue;

        var caption = {
            label: track.name || track.lang || ("Subtitle " + (i + 1)),
            lang: track.lang || "",
            isHlsTrack: true,
            hlsTrackId: track.id,
            default: track.default === true
        };

        playerCaptions.push(caption);

        playerSubtitleData.push({
            caption: caption,
            cues: [],
            activeCueIndex: -1
        });

        if (caption.default && defaultTrackIndex < 0) {
            defaultTrackIndex = playerCaptions.length - 1;
        }
    }

    if (playerCaptions.length) {
        selectedSubtitleIndex = defaultTrackIndex >= 0
            ? defaultTrackIndex
            : 0;
    }

    if (hlsPlayer) {
        var selectedCaption = selectedSubtitleIndex >= 0
            ? playerCaptions[selectedSubtitleIndex]
            : null;

        hlsPlayer.subtitleTrack = selectedCaption
            ? selectedCaption.hlsTrackId
            : -1;
    }

    updateSubtitleButton();

    if (subtitleMenuOpen) {
        renderSubtitleMenu();
    }

    console.log("[Bisnor HLS] Subtitle tracks:", tracks);
}

function renderSubtitleMenu() {
    var container = document.getElementById("player-subtitle-options");

    if (!container) return;

    container.innerHTML = "";

    var options = [{
        label: "خاموش",
        index: -1
    }];

    for (var i = 0; i < playerCaptions.length; i++) {
        var caption = playerCaptions[i];
        var label = String(caption.label || "").trim();
        var lang = String(caption.lang || "").trim();

        var normalizedLabel = label.toLowerCase();
        var normalizedLang = lang.toLowerCase();

        var isPersian =
            normalizedLabel === "un" ||
            normalizedLang === "un" ||
            normalizedLabel === "pe" ||
            normalizedLang === "pe" ||
            normalizedLabel === "per" ||
            normalizedLang === "per" ||
            normalizedLabel === "fa" ||
            normalizedLang === "fa" ||
            normalizedLabel === "fas" ||
            normalizedLang === "fas" ||
            normalizedLabel === "fa-ir" ||
            normalizedLang === "fa-ir";

        options.push({
            label: isPersian ? "فارسی" : getSubtitleDisplayName(caption),
            index: i
        });
    }

    for (var j = 0; j < options.length; j++) {
        var option = document.createElement("div");

        option.className = "subtitle-option";
        option.textContent = options[j].label;

        if (options[j].index === selectedSubtitleIndex) {
            option.className += " active";
        }

        container.appendChild(option);
    }
}

function openSubtitleMenu() {
    if (!playerCaptions.length) return;

    subtitleMenuOpen = true;

    var menu = document.getElementById("player-subtitle-menu");

    if (menu) {
        menu.style.display = "block";
    }

    var header = document.querySelector(".player-header");
    var footer = document.querySelector(".player-footer");

    if (header) header.classList.remove("hidden");
    if (footer) footer.classList.remove("hidden");

    renderSubtitleMenu();
    showPlayerFooter();
}

function closeSubtitleMenu() {
    subtitleMenuOpen = false;

    var menu = document.getElementById("player-subtitle-menu");

    if (menu) {
        menu.style.display = "none";
    }
}

function updateSubtitleOverlay(timeSeconds) {
    var overlay = document.getElementById("player-subtitle-overlay");

    if (!overlay) return;

    if (selectedSubtitleIndex < 0) {
        overlay.textContent = "";
        overlay.style.display = "none";
        return;
    }

    var data = playerSubtitleData[selectedSubtitleIndex];

    if (!data || !data.cues) {
        overlay.textContent = "";
        overlay.style.display = "none";
        return;
    }

    var activeCue = -1;

    for (var i = 0; i < data.cues.length; i++) {
        var cue = data.cues[i];

        if (
            timeSeconds >= cue.start &&
            timeSeconds <= cue.end
        ) {
            activeCue = i;
            break;
        }
    }

    data.activeCueIndex = activeCue;

    if (activeCue < 0) {
        overlay.textContent = "";
        overlay.style.display = "none";
        return;
    }

    var captionLabel = String(
        data.caption.label || data.caption.lang || ""
    ).toUpperCase();

    overlay.style.direction =
        captionLabel === "ENG" ||
        captionLabel === "EN" ||
        captionLabel.indexOf("EN-") === 0
            ? "ltr"
            : "rtl";

    overlay.textContent = data.cues[activeCue].text;
    overlay.style.display = "block";
}


function setSubtitleTrack(index) {
    if (index < -1 || index >= playerCaptions.length) return;

    selectedSubtitleIndex = index;

    var selectedCaption = index >= 0
        ? playerCaptions[index]
        : null;

    if (playerEngine === "avplay" && window.webapis && webapis.avplay) {
        try {
            if (avplaySubtitleHideTimer) {
                clearTimeout(avplaySubtitleHideTimer);
                avplaySubtitleHideTimer = null;
            }

            var overlay = document.getElementById("player-subtitle-overlay");

            if (overlay) {
                overlay.textContent = "";
                overlay.style.display = "none";
            }

            if (selectedCaption && selectedCaption.isAvplayTrack) {
                webapis.avplay.setSilentSubtitle(false);

                webapis.avplay.setSelectTrack(
                    "TEXT",
                    selectedCaption.avplayTrackIndex
                );

                console.log(
                    "[Bisnor AVPlay] Selected subtitle:",
                    selectedCaption.label,
                    selectedCaption.avplayTrackIndex
                );
            } else {
                webapis.avplay.setSilentSubtitle(true);
            }
        } catch (e) {
            console.log("[Bisnor AVPlay] Subtitle selection error:", e.message);
        }

    } else if (playerEngine === "hls" && hlsPlayer) {
        hlsPlayer.subtitleTrack = selectedCaption
            ? selectedCaption.hlsTrackId
            : -1;

        var overlay = document.getElementById("player-subtitle-overlay");

        if (overlay) {
            overlay.textContent = "";
            overlay.style.display = "none";
        }

        if (selectedCaption) {
            var subtitleData = playerSubtitleData[index];

            if (subtitleData) {
                subtitleData.activeCueIndex = -1;
            }

            updateSubtitleOverlay(getPlayerCurrentTime() / 1000);
        }
    }

    updateSubtitleButton();
    renderSubtitleMenu();
}


function cycleSubtitleTrack(direction) {
    var optionCount = playerCaptions.length + 1;

    if (optionCount <= 1) return;

    var currentOption = selectedSubtitleIndex + 1;

    currentOption = (
        currentOption + direction + optionCount
    ) % optionCount;

    setSubtitleTrack(currentOption - 1);
}

function clearSubtitleRendering() {
    if (avplaySubtitleHideTimer) {
        clearTimeout(avplaySubtitleHideTimer);
        avplaySubtitleHideTimer = null;
    }
    if (subtitleOverlayTimer) {
        clearInterval(subtitleOverlayTimer);
        subtitleOverlayTimer = null;
    }

    var overlay = document.getElementById("player-subtitle-overlay");

    if (overlay) {
        overlay.textContent = "";
        overlay.style.display = "none";
    }

    playerCaptions = [];
    playerSubtitleData = [];
    selectedSubtitleIndex = -1;

    closeSubtitleMenu();
    updateSubtitleButton();
}

function handleHlsSubtitleCues(data) {
    if (
        !playerOpen ||
        playerEngine !== "hls" ||
        !data ||
        data.type !== "subtitles" ||
        !data.cues
    ) {
        return;
    }

    var trackIndex = -1;

    if (data.track === "default") {
        for (var i = 0; i < playerCaptions.length; i++) {
            if (
                playerCaptions[i].isHlsTrack &&
                playerCaptions[i].default
            ) {
                trackIndex = i;
                break;
            }
        }
    } else {
        var match = String(data.track).match(/^subtitles(\d+)$/);

        if (match) {
            var hlsTrackId = parseInt(match[1], 10);

            for (var j = 0; j < playerCaptions.length; j++) {
                if (
                    playerCaptions[j].isHlsTrack &&
                    playerCaptions[j].hlsTrackId === hlsTrackId
                ) {
                    trackIndex = j;
                    break;
                }
            }
        }
    }

    if (trackIndex < 0) return;

    var subtitleData = playerSubtitleData[trackIndex];

    if (!subtitleData) return;

    for (var k = 0; k < data.cues.length; k++) {
        var cue = data.cues[k];

        if (!cue || !cue.text) continue;

        subtitleData.cues.push({
            start: cue.startTime,
            end: cue.endTime,
            text: cue.text
        });
    }

    subtitleData.cues.sort(function (a, b) {
        return a.start - b.start;
    });

    if (!subtitleOverlayTimer) {
        subtitleOverlayTimer = setInterval(function () {
            if (!playerOpen || playerEngine !== "hls") return;

            updateSubtitleOverlay(getPlayerCurrentTime() / 1000);
        }, 200);
    }

    updateSubtitleOverlay(getPlayerCurrentTime() / 1000);
}
    function destroyBrowserPlayer() {
        clearSubtitleRendering();
        if (subtitleOverlayTimer) {
            clearInterval(subtitleOverlayTimer);
            subtitleOverlayTimer = null;
        }

        playerCaptions = [];
        playerSubtitleData = [];
        selectedSubtitleIndex = -1;

        var subtitleOverlay = document.getElementById(
            "player-subtitle-overlay"
        );

        if (subtitleOverlay) {
            subtitleOverlay.textContent = "";
            subtitleOverlay.style.display = "none";
        }
        if (hlsPlayer) {
            try {
                hlsPlayer.destroy();
            } catch (e) {
                console.log("[Bisnor HLS] Destroy error:", e.message);
            }

            hlsPlayer = null;
        }

        var video = getActiveVideo();

        if (video) {
            video.pause();
            video.onloadedmetadata = null;
            video.onloadeddata = null;
            video.onplaying = null;
            video.ontimeupdate = null;
            video.onwaiting = null;
            video.onerror = null;
            video.onended = null;
            video.removeAttribute("src");

            try {
                video.load();
            } catch (e) { }

            video.style.display = "none";
        }
    }

    function startBrowserPlayback(url, startPosition, mode) {
        var video = getActiveVideo();
        var playerStatus = document.getElementById("player-status");
        var avElement = document.getElementById("av-player");

        if (!video) {
            playerStatus.textContent = "عنصر HTML5 Video پیدا نشد.";
            return;
        }

        stopAvPlayback();
        destroyBrowserPlayer();

        playerEngine = mode;

        if (avElement) {
            avElement.style.display = "none";
        }

        video.style.display = "block";
        video.controls = false;
        video.autoplay = false;
        video.preload = "auto";
        video.style.position = "absolute";
        video.style.top = "0";
        video.style.right = "0";
        video.style.bottom = "0";
        video.style.left = "0";
        video.style.width = "100%";
        video.style.height = "100%";
        video.style.zIndex = "1";
        video.style.objectFit = "contain";
        video.style.background = "#000";
        video.style.visibility = "visible";

        video.onloadedmetadata = function () {
            var duration = getPlayerDuration();

            document.getElementById("player-duration").textContent =
                formatPlayerTime(duration);

            if (startPosition > 0 && duration > 0) {
                seekPlayerTo(Math.min(startPosition, duration));
            }
        };

        video.onplaying = function () {
            playerPlaying = true;
            playerPaused = false;
            playerStatus.textContent = "";
            updatePlayerControls();
            showPlayerFooter();
        };

        video.onwaiting = function () {
            playerStatus.textContent = "در حال بارگذاری...";
        };

        video.onerror = function () {
            var error = video.error;
            var errorCode = error ? error.code : "unknown";

            playerPlaying = false;
            playerStatus.textContent = "پخش این فرمت یا کدک پشتیبانی نمی‌شود.";

            updatePlayerControls();

            console.log("[Bisnor HTML5] Playback error:", errorCode);
            console.log("[Bisnor HTML5] Source:", url);
        };

        video.ontimeupdate = function () {
            if (!playerOpen || seekHoldTimer) return;

            var currentTime = getPlayerCurrentTime();
            var duration = getPlayerDuration();

            if (currentTime <= 0) return;

            playerStatus.textContent = "";
            updatePlayerSeekbar(currentTime);

            if (currentTime - lastProgressSavedTime >= 5000) {
                lastProgressSavedTime = currentTime;
                savePlaybackProgress(currentTime, duration);
            }
        };

        video.onended = function () {
            var duration = getPlayerDuration();
            savePlaybackProgress(0, duration);
            closePlayer();
        };

        function beginPlayback() {
            if (!playerOpen) return;

            var result = video.play();

            if (result && typeof result.catch === "function") {
                result.catch(function (error) {
                    playerPlaying = false;
                    playerPaused = false;
                    playerStatus.textContent = "شروع پخش ناموفق بود.";
                    console.log("[Bisnor Player] Play error:", error.message);
                });
            }
        }

        if (mode === "hls") {
            if (!window.Hls || !Hls.isSupported()) {
                playerStatus.textContent = "موتور HLS در این دستگاه در دسترس نیست.";
                return;
            }

            try {
                hlsPlayer = new Hls({
                    enableWorker: false,
                    autoStartLoad: true,
                    debug: false,
                    renderTextTracksNatively: false
                });

                hlsPlayer.on(Hls.Events.SUBTITLE_TRACKS_UPDATED, function (event, data) {
    if (!playerOpen || playerEngine !== "hls") return;

    registerHlsSubtitleTracks(
        data && data.subtitleTracks
            ? data.subtitleTracks
            : []
    );
});

hlsPlayer.on(Hls.Events.CUES_PARSED, function (event, data) {
    handleHlsSubtitleCues(data);
});

                hlsPlayer.on(Hls.Events.MEDIA_ATTACHED, function () {
                    hlsPlayer.loadSource(url);
                });

                hlsPlayer.on(Hls.Events.MANIFEST_PARSED, function () {
                    playerStatus.textContent = "استریم دریافت شد؛ شروع پخش...";
                    beginPlayback();
                });

                hlsPlayer.on(Hls.Events.ERROR, function (event, data) {
                    if (!data.fatal) return;

                    if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
                        playerStatus.textContent = "خطای ارتباط با استریم؛ تلاش مجدد...";

                        try {
                            hlsPlayer.startLoad();
                        } catch (e) { }

                        return;
                    }

                    if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
                        playerStatus.textContent = "در حال بازیابی خطای ویدئو...";

                        try {
                            hlsPlayer.recoverMediaError();
                        } catch (e) {
                            playerPlaying = false;
                            playerStatus.textContent = "این استریم با دستگاه سازگار نیست.";
                        }

                        return;
                    }

                    playerPlaying = false;
                    playerPaused = false;
                    playerStatus.textContent = "خطای HLS: " + data.details;
                    updatePlayerControls();
                });

                playerStatus.textContent = "در حال دریافت استریم...";
                hlsPlayer.attachMedia(video);

            } catch (e) {
                playerPlaying = false;
                playerStatus.textContent = "راه‌اندازی HLS ناموفق بود.";
                console.log("[Bisnor HLS] Start error:", e.message);
            }

            return;
        }

        video.src = url;
        playerStatus.textContent = "در حال بارگذاری ویدئو...";
        video.load();

        if (video.readyState >= 2) {
            beginPlayback();
        } else {
            video.onloadeddata = beginPlayback;
        }
    }

    function startPlayerPlayback(startPosition) {
        if (!playerSourceUrl) return;

        var video = getActiveVideo();
        var cleanUrl = playerSourceUrl.split("?")[0]
            .split("#")[0]
            .toLowerCase();
        console.log(cleanUrl);
        var isHls = /\.m3u8$/i.test(cleanUrl);
        var isMp4 = /\.mp4$/i.test(cleanUrl);
        var isMkv = /\.mkv$/i.test(cleanUrl);

        if (isHls) {
            if (window.Hls && Hls.isSupported()) {
                startBrowserPlayback(playerSourceUrl, startPosition, "hls");
                return;
            }

            if (video && video.canPlayType("application/vnd.apple.mpegurl")) {
                startBrowserPlayback(playerSourceUrl, startPosition, "html5");
                return;
            }

            if (window.webapis && webapis.avplay) {
                startAvPlayback(startPosition);
                return;
            }

            document.getElementById("player-status").textContent =
                "هیچ موتور سازگاری برای HLS موجود نیست.";

            return;
        }

        if (isMp4 && video && video.canPlayType("video/mp4")) {
            startBrowserPlayback(playerSourceUrl, startPosition, "html5");
            return;
        }

        if ((isMp4 || isMkv || !isHls) &&
            window.webapis && webapis.avplay) {
            startAvPlayback(startPosition);
            return;
        }

        document.getElementById("player-status").textContent =
            "فرمت این فایل در دستگاه پشتیبانی نمی‌شود.";
    }

    function startSeekHold(forward) {
        if (!playerOpen || !playerPlaying) return;

        var direction = forward ? 1 : -1;

        if (seekHoldTimer) {
            if (seekHoldDirection === direction) return;
            stopSeekHold();
        }

        try {
            if (playerFooterTimer) {
                clearTimeout(playerFooterTimer);
                playerFooterTimer = null;
            }

            var footer = document.querySelector(".player-footer");
            var header = document.querySelector(".player-header");

            if (footer) footer.classList.remove("hidden");
            if (header) header.classList.remove("hidden");

            seekHoldDirection = direction;
            seekHoldDuration = getPlayerDuration();
            seekTargetTime = getPlayerCurrentTime();

            if (seekTargetTime < 0) seekTargetTime = 0;

            seekTargetTime += direction * 20000;

            seekHoldTimer = setInterval(function () {
                if (!playerOpen) {
                    stopSeekHold();
                    return;
                }

                seekTargetTime += direction * 20000;

                var duration = getPlayerDuration() || seekHoldDuration;

                if (duration > 0) {
                    seekHoldDuration = duration;
                    seekTargetTime = Math.max(0, Math.min(duration, seekTargetTime));
                    updatePlayerSeekbar(seekTargetTime);
                } else {
                    document.getElementById("player-current-time").textContent =
                        formatPlayerTime(seekTargetTime);
                }
            }, 350);

            updatePlayerSeekbar(seekTargetTime);
        } catch (e) {
            stopSeekHold();
            console.log("[Bisnor TV] Seek hold error:", e.message);
        }
    }

    function stopSeekHold() {
        if (!seekHoldTimer) return;

        clearInterval(seekHoldTimer);
        seekHoldTimer = null;

        var target = seekTargetTime;
        seekHoldDirection = 0;

        if (playerPlaying) {
            seekPlayerTo(target);
        }

        seekHoldDuration = 0;
        showPlayerFooter();
    }

    function updateSelection() {
        if (lastFocusedCard) {
            lastFocusedCard.classList.remove("active");
            lastFocusedCard = null;
        }

        if (!heroSelected) {
            var container = document.getElementById(ROWS[selectedRow].listId);
            var card = container.querySelector(
                '.card[data-index="' + selected + '"]',
            );

            if (card) {
                card.classList.add("active");
                var deleteButton = card.querySelector(".recent-delete-button");

                if (deleteButton) {
                    deleteButton.classList.toggle(
                        "focused",
                        ROWS[selectedRow].key === "recent" && recentDeleteFocused
                    );
                }
                lastFocusedCard = card;

                var cardRect = card.getBoundingClientRect();
                var containerRect = container.getBoundingClientRect();
                var edgeSpace = container.clientWidth * 0.05;

                var safeLeft = containerRect.left + edgeSpace;
                var safeRight = containerRect.right - edgeSpace;

                if (cardRect.left < safeLeft) {
                    container.scrollLeft += cardRect.left - safeLeft;
                } else if (cardRect.right > safeRight) {
                    container.scrollLeft += cardRect.right - safeRight;
                }
            }
        }

        if (!detailOpen && ROWS[selectedRow].key === "movies" && currentMedia()) {
            activeMedia = currentMedia();
        }

        heroOpen.classList.toggle(
            "active",
            heroSelected && heroActionSelected === 0,
        );

        searchOpenButton.classList.toggle(
            "active",
            heroSelected && heroActionSelected === 1,
        );
    }

    function selectNearestInRow(targetRow) {
        var targetList = dataByRow[ROWS[targetRow].key];

        if (!targetList || !targetList.length) {
            return false;
        }

        var oldList = currentList();
        var ratio = oldList.length > 1 ? selected / (oldList.length - 1) : 0;

        selectedRow = targetRow;

        selected = Math.round(ratio * Math.max(0, targetList.length - 1));

        updateSelection();

        var section = document.getElementById(ROWS[targetRow].sectionId);
        var app = document.getElementById("app");

        var appRect = app.getBoundingClientRect();
        var sectionRect = section.getBoundingClientRect();

        app.scrollTop += sectionRect.top - appRect.top - 15;

        return true;
    }

    function loadSeriesSeasons(media) {
        seriesSeasons = [];
        selectedSeasonIndex = 0;
        selectedQualityIndex = 0;
        selectedEpisodeIndex = 0;

        seasonList.innerHTML = "";
        qualityList.innerHTML = "";
        episodeList.innerHTML = "";

        seriesSelector.style.display = "block";

        seasonList.textContent = "در حال دریافت فصل‌ها...";
        qualityList.textContent = "ابتدا یک فصل انتخاب کنید.";
        episodeList.textContent = "ابتدا کیفیت را انتخاب کنید.";

        var endpoint = "/api/season/by/serie/" + media.id + "/" + API_KEY + "/";

        fetchEndpoint(endpoint, function (error, raw) {
            if (!detailOpen || activeMedia !== media) return;

            if (error) {
                seasonList.textContent = "دریافت فصل‌ها ناموفق بود.";
                return;
            }

            var rawSeasons;

            try {
                var parsedSeasons =
                    typeof raw === "string" ? JSON.parse(raw || "[]") : raw;

                rawSeasons = extractArray(parsedSeasons);
            } catch (e) {
                seasonList.textContent = "پردازش اطلاعات فصل‌ها ناموفق بود.";
                console.log("[Bisnor TV] Season JSON error: " + e.message);
                return;
            }

            var groupedSeasons = {};

            for (var i = 0; i < rawSeasons.length; i++) {
                var item = rawSeasons[i];
                var title = item.title || "";

                var match = title.match(
                    /^(.*?)\s+(360|480|720|1080|1440|2160)\s*(.*)$/i,
                );

                var seasonTitle = match ? match[1].trim() : title.trim();

                var qualityTitle = match
                    ? match[2] + (match[3] ? " " + match[3].trim() : "")
                    : "کیفیت پیش‌فرض";

                if (!seasonTitle) {
                    seasonTitle = title;
                }

                var seasonKey = seasonTitle;

                if (!groupedSeasons[seasonKey]) {
                    groupedSeasons[seasonKey] = {
                        title: seasonTitle,
                        qualities: [],
                    };
                }

                groupedSeasons[seasonKey].qualities.push({
                    title: qualityTitle,
                    episodes: item.episodes || [],
                });
            }

            seriesSeasons = [];

            for (var key in groupedSeasons) {
                if (groupedSeasons.hasOwnProperty(key)) {
                    seriesSeasons.push(groupedSeasons[key]);
                }
            }

            seasonList.innerHTML = "";

            if (!seriesSeasons.length) {
                seasonList.textContent = "فصلی برای این سریال پیدا نشد.";
                return;
            }

            for (var j = 0; j < seriesSeasons.length; j++) {
                (function (index) {
                    var item = document.createElement("div");

                    item.className = "selector-item";
                    item.textContent = seriesSeasons[index].title;

                    item.addEventListener("click", function () {
                        detailFocusArea = "seasons";
                        selectSeriesSeason(index);
                    });

                    seasonList.appendChild(item);
                })(j);
            }
            var saved = activeMedia;

            var hasSavedSelection = (
                Number(saved.position) > 0 ||
                !!saved.lastSeasonTitle ||
                !!saved.lastQualityTitle ||
                !!saved.lastEpisodeTitle
            );

            if (!hasSavedSelection) {
                detailFocusArea = "seasons";
                selectedSeasonIndex = 0;
                selectedQualityIndex = 0;
                selectedEpisodeIndex = 0;
                updateSeriesFocus();
                return;
            }

            var seasonIndex = 0;
            var saved = activeMedia;
            var seasonIndex = 0;

            if (saved.lastSeasonTitle) {
                for (var s = 0; s < seriesSeasons.length; s++) {
                    if (seriesSeasons[s].title === saved.lastSeasonTitle) {
                        seasonIndex = s;
                        break;
                    }
                }
            }

            selectSeriesSeason(seasonIndex);

            var selectedSeason = seriesSeasons[seasonIndex];
            var qualityIndex = 0;

            if (saved.lastQualityTitle && selectedSeason) {
                for (var q = 0; q < selectedSeason.qualities.length; q++) {
                    if (selectedSeason.qualities[q].title === saved.lastQualityTitle) {
                        qualityIndex = q;
                        break;
                    }
                }
            }

            selectSeriesQuality(qualityIndex);

            var selectedQuality = selectedSeason.qualities[qualityIndex];

            if (saved.lastEpisodeTitle && selectedQuality) {
                for (var e = 0; e < selectedQuality.episodes.length; e++) {
                    var episodeTitle = selectedQuality.episodes[e].title || "";

                    if (episodeTitle === saved.lastEpisodeTitle) {
                        selectedEpisodeIndex = e;
                        break;
                    }
                }
            } else if (saved.lastEpisodeIndex >= 0) {
                selectedEpisodeIndex = Math.min(
                    saved.lastEpisodeIndex,
                    Math.max(0, selectedQuality.episodes.length - 1)
                );
            }

            var resumeQuality = selectedSeason &&
                selectedSeason.qualities[qualityIndex];

            var resumeEpisode = resumeQuality &&
                resumeQuality.episodes[selectedEpisodeIndex];

            var canResume = (
                Number(saved.position) > 0 &&
                resumeEpisode &&
                resumeEpisode.sources &&
                resumeEpisode.sources.length > 0
            );

            continueButton.disabled = !canResume;
            continueButton.style.opacity = canResume ? "1" : "0.5";

            detailFocusArea = canResume ? "buttons" : "episodes";
            detailButtonSelected = 0;

            updateSeriesFocus();
        });
    }

    function selectSeriesSeason(index) {
        if (index < 0 || index >= seriesSeasons.length) return;

        selectedSeasonIndex = index;
        selectedQualityIndex = 0;
        selectedEpisodeIndex = 0;

        var seasonItems = seasonList.querySelectorAll(".selector-item");

        for (var i = 0; i < seasonItems.length; i++) {
            seasonItems[i].classList.toggle("active", i === index);
        }

        var qualities = seriesSeasons[index].qualities || [];

        qualityList.innerHTML = "";
        episodeList.innerHTML = "";

        if (!qualities.length) {
            qualityList.textContent = "کیفیتی برای این فصل موجود نیست.";
            episodeList.textContent = "قسمتی برای این فصل موجود نیست.";
            updateSeriesFocus();
            return;
        }

        for (var j = 0; j < qualities.length; j++) {
            (function (qualityIndex) {
                var item = document.createElement("div");

                item.className = "selector-item";
                item.textContent = qualities[qualityIndex].title;

                item.addEventListener("click", function () {
                    detailFocusArea = "qualities";
                    selectSeriesQuality(qualityIndex);
                });

                qualityList.appendChild(item);
            })(j);
        }

        episodeList.textContent = "ابتدا کیفیت را انتخاب کنید.";

        updateSeriesFocus();
    }

    function selectSeriesQuality(index) {
        if (!seriesSeasons[selectedSeasonIndex]) return;

        var qualities = seriesSeasons[selectedSeasonIndex].qualities || [];

        if (index < 0 || index >= qualities.length) return;

        selectedQualityIndex = index;
        selectedEpisodeIndex = 0;

        var qualityItems = qualityList.querySelectorAll(".selector-item");

        for (var i = 0; i < qualityItems.length; i++) {
            qualityItems[i].classList.toggle("active", i === index);
        }

        var episodes = qualities[index].episodes || [];

        episodeList.innerHTML = "";

        if (!episodes.length) {
            episodeList.textContent = "قسمتی برای این کیفیت موجود نیست.";
            updateSeriesFocus();
            return;
        }

        for (var j = 0; j < episodes.length; j++) {
            (function (episodeIndex) {
                var item = document.createElement("div");

                item.className = "selector-item";
                item.textContent =
                    episodes[episodeIndex].title || "قسمت " + (episodeIndex + 1);

                item.addEventListener("click", function () {
                    selectedEpisodeIndex = episodeIndex;
                    detailFocusArea = "episodes";
                    updateSeriesFocus();
                });

                episodeList.appendChild(item);
            })(j);
        }

        updateSeriesFocus();
    }

    function updateSeriesFocus() {
        var seasonItems = seasonList.querySelectorAll(".selector-item");
        var qualityItems = qualityList.querySelectorAll(".selector-item");
        var episodeItems = episodeList.querySelectorAll(".selector-item");

        for (var i = 0; i < seasonItems.length; i++) {
            seasonItems[i].classList.toggle(
                "focused",
                detailFocusArea === "seasons" && i === selectedSeasonIndex
            );
        }

        for (var j = 0; j < qualityItems.length; j++) {
            qualityItems[j].classList.toggle(
                "focused",
                detailFocusArea === "qualities" && j === selectedQualityIndex
            );
        }

        for (var k = 0; k < episodeItems.length; k++) {
            var episodeTitle = (
                seriesSeasons[selectedSeasonIndex] &&
                seriesSeasons[selectedSeasonIndex].qualities[selectedQualityIndex] &&
                seriesSeasons[selectedSeasonIndex].qualities[selectedQualityIndex].episodes[k]
            );

            var isLastWatched = false;

            if (activeMedia && episodeTitle) {
                if (activeMedia.lastEpisodeTitle) {
                    isLastWatched = episodeTitle.title === activeMedia.lastEpisodeTitle;
                } else if (activeMedia.lastEpisodeIndex !== undefined) {
                    isLastWatched = k === Number(activeMedia.lastEpisodeIndex);
                }
            }

            episodeItems[k].classList.toggle("active", isLastWatched);
            episodeItems[k].classList.toggle(
                "focused",
                detailFocusArea === "episodes" && k === selectedEpisodeIndex
            );
        }

        updateDetailsSelection();
    }

    function getMovieQualityLabel(source) {
    if (!source) return "کیفیت نامشخص";

    var quality = "";

    var values = [
        source.quality,
        source.resolution,
        source.name,
        source.title,
        source.label
    ];

    for (var i = 0; i < values.length; i++) {
        if (values[i] === undefined || values[i] === null) continue;

        var value = String(values[i]).trim();

        if (value) {
            quality = value;
            break;
        }
    }

    if (!quality && source.url) {
        var urlMatch = String(source.url).match(
            /(2160|1440|1080|720|576|540|480|360)(?:p|x\d+)?/i
        );

        if (urlMatch) {
            quality = urlMatch[0];
        }
    }

    if (!quality) quality = "تیزر";

    return quality;
}

function getMovieSourceDisplayLabel(source, index, sources) {
    var parts = [];
    var quality = getMovieQualityLabel(source);

    parts.push(quality);

    var size = source.size ||
        source.filesize ||
        source.file_size ||
        source.volume ||
        "";

    if (size) {
        parts.push(String(size));
    }

    var duplicateCount = 0;
    var duplicateIndex = 0;

    for (var i = 0; i < sources.length; i++) {
        if (getMovieQualityLabel(sources[i]) === quality) {
            duplicateCount++;

            if (i <= index) {
                duplicateIndex++;
            }
        }
    }

    if (duplicateCount > 1) {
        parts.push("(" + duplicateIndex + ")");
    }

    return parts.join(" | ");
}

    function loadMovieQualities(media) {
        movieSources = [];
        selectedMovieQualityIndex = 0;

        movieQualityList.innerHTML = "";
        movieQualitySelector.style.display = "block";

        if (!media || !media.sources || !media.sources.length) {
            movieQualityList.textContent = "کیفیتی برای این فیلم موجود نیست.";
            detailFocusArea = "buttons";
            return;
        }

        for (var i = 0; i < media.sources.length; i++) {
            var source = media.sources[i];

            if (source && source.url) {
                movieSources.push(source);
            }
        }

        if (!movieSources.length) {
            movieQualityList.textContent = "لینک پخش برای این فیلم موجود نیست.";
            detailFocusArea = "buttons";
            return;
        }

        for (var k = 0; k < movieSources.length; k++) {
            (function (index) {
                var item = document.createElement("div");

                item.className = "selector-item";
                item.textContent = getMovieSourceDisplayLabel(
    movieSources[index],
    index,
    movieSources
);

                item.addEventListener("click", function () {
                    selectedMovieQualityIndex = index;
                    detailFocusArea = "movie-qualities";
                    updateMovieQualityFocus();
                });

                movieQualityList.appendChild(item);
            })(k);
        }
        if (media.lastQualityLabel) {
            if (Number(media.position) > 0 && media.lastQualityLabel) {
                for (var q = 0; q < movieSources.length; q++) {
                    if (getMovieQualityLabel(movieSources[q]) === media.lastQualityLabel) {
                        selectedMovieQualityIndex = q;
                        break;
                    }
                }
            }
        }

        var resumeSource = movieSources[selectedMovieQualityIndex];

        continueButton.disabled = !(
            Number(media.position) > 0 &&
            resumeSource &&
            resumeSource.url
        );

        continueButton.style.opacity =
            continueButton.disabled ? "0.5" : "1";

        if (Number(media.position) > 0 && !continueButton.disabled) {
            detailFocusArea = "buttons";
            detailButtonSelected = 0;
        } else {
            detailFocusArea = "movie-qualities";
        }

        updateMovieQualityFocus();
    }

    function updateMovieQualityFocus() {
        var items = movieQualityList.querySelectorAll(".selector-item");

        for (var i = 0; i < items.length; i++) {
            items[i].classList.toggle("active", i === selectedMovieQualityIndex);

            items[i].classList.toggle(
                "focused",
                detailFocusArea === "movie-qualities" &&
                i === selectedMovieQualityIndex,
            );
        }

        updateDetailsSelection();
    }

    function mergeRecentPlayback(media) {
    if (!media) return media;

    var items = loadRecentMedia();
    var type = media.type === "serie" ? "serie" : "movie";
    var mediaId = String(media.id || "");
    var mediaTitle = String(media.title || "");

    for (var i = 0; i < items.length; i++) {
        var item = items[i];

        if (item.type !== type) continue;

        var sameId = mediaId &&
            String(item.id || "") === mediaId;

        var sameTitle = mediaTitle &&
            String(item.title || "") === mediaTitle;

        if (!sameId && !sameTitle) continue;

        var merged = {};

        for (var key in media) {
            if (media.hasOwnProperty(key)) {
                merged[key] = media[key];
            }
        }

        merged.position = Number(item.position) || 0;
        merged.duration = Number(item.duration) || 0;
        merged.lastQualityLabel = item.lastQualityLabel || "";
        merged.lastSeasonTitle = item.lastSeasonTitle || "";
        merged.lastQualityTitle = item.lastQualityTitle || "";
        merged.lastEpisodeTitle = item.lastEpisodeTitle || "";
        merged.lastEpisodeIndex = Number(item.lastEpisodeIndex) || 0;

        return merged;
    }

    return media;
}

    function openDetails(media) {
        media = media || currentMedia();

        if (!media) return;
        media = mergeRecentPlayback(media);
        activeMedia = media;
        detailOpen = true;
        var hasSavedProgress = Number(media.position) > 0;

        continueButton.style.display =
            hasSavedProgress ? "inline-flex" : "none";

        continueButton.disabled = hasSavedProgress;
        continueButton.style.opacity = hasSavedProgress ? "0.5" : "1";

        detailButtonSelected = 0;
        detailFocusArea = "buttons";

        detailTitle.textContent = media.title;

        detailDescription.textContent =
            media.description || "توضیحات این عنوان موجود نیست.";

        detailYear.textContent = media.year || "سال نامشخص";
        detailGenre.textContent = media.genre || "ژانر نامشخص";

        detailRating.textContent =
            media.imdb > 0 ? "★ IMDb " + media.imdb.toFixed(1) : "IMDb نامشخص";

        detailLabel.textContent =
            media.type === "serie" ? "جزئیات سریال" : "جزئیات فیلم";

        details.style.display = "block";

        var poster = media.image || media.cover || media.backdrop;
        var backdrop = media.backdrop || media.cover || media.image;

        detailPoster.style.backgroundImage = poster
            ? "url('" + poster.replace(/'/g, "%27") + "')"
            : "linear-gradient(145deg,#34394b,#171a24)";

        detailBackdrop.style.backgroundImage = backdrop
            ? "url('" + backdrop.replace(/'/g, "%27") + "')"
            : "none";

        if (media.type === "serie") {
            movieQualitySelector.style.display = "none";
            movieSources = [];
            seriesSelector.style.display = "block";

            loadSeriesSeasons(media);
        } else {
            seriesSelector.style.display = "none";
            seriesSeasons = [];

            loadMovieQualities(media);
        }

        updateDetailsSelection();
    }

    function closeDetails() {
        detailOpen = false;
        details.style.display = "none";

        if (returnToSearch) {
            returnToSearch = false;

            document.getElementById("app").style.display = "none";
            searchScreen.style.display = "block";

            searchOpen = true;
            searchFocusArea = "results";

            searchInput.blur();
            updateSearchSelection();

            return;
        }

        updateSelection();
    }

    var playerFooterTimer = null;

    function showPlayerFooter() {
        var footer = document.querySelector(".player-footer");
        var header = document.querySelector(".player-header");

        if (!footer || !header || !playerOpen) return;

        footer.classList.remove("hidden");
        header.classList.remove("hidden");

        if (playerFooterTimer) {
            clearTimeout(playerFooterTimer);
            playerFooterTimer = null;
        }

        if (playerPaused || playerControlsFocus) return;

        playerFooterTimer = setTimeout(function () {
            if (playerOpen && playerPlaying && !playerControlsFocus) {
                footer.classList.add("hidden");
                header.classList.add("hidden");
            }

            playerFooterTimer = null;
        }, 5000);
    }

    function hidePlayerFooter() {
        var footer = document.querySelector(".player-footer");
        var header = document.querySelector(".player-header");

        if (footer) footer.classList.add("hidden");
        if (header) header.classList.add("hidden");

        if (playerFooterTimer) {
            clearTimeout(playerFooterTimer);
            playerFooterTimer = null;
        }
    }

    function startAvPlayback(startPosition) {
        if (!playerOpen || !playerSourceUrl) return;

        var playerScreen = document.getElementById("player-screen");
        var playerStatus = document.getElementById("player-status");
        stopAvPlayback();
        destroyBrowserPlayer();
        playerEngine = "avplay";
        try {
            var avPlayerElement = document.getElementById("av-player");

            if (!avPlayerElement) {
                avPlayerElement = document.createElement("object");
                avPlayerElement.id = "av-player";
                avPlayerElement.type = "application/avplayer";
                avPlayerElement.className = "av-player-surface";

                playerScreen.insertBefore(avPlayerElement, playerScreen.firstChild);
            }
            avPlayerElement.style.display = "block";
            avPlayerElement.style.visibility = "visible";
            var screenWidth = document.documentElement.clientWidth;
            var ratio = 1920 / screenWidth;

            avPlayerElement.style.position = "absolute";
            avPlayerElement.style.left = "0";
            avPlayerElement.style.top = "0";
            avPlayerElement.style.width = "100vw";
            avPlayerElement.style.height = "100vh";
            avPlayerElement.style.zIndex = "1";
            
            webapis.avplay.open(playerSourceUrl);

            webapis.avplay.setDisplayRect(
                0,
                0,
                Math.round(screenWidth * ratio),
                Math.round(document.documentElement.clientHeight * ratio)
            );

            webapis.avplay.setDisplayMethod("PLAYER_DISPLAY_MODE_LETTER_BOX");

            webapis.avplay.setListener({
                onbufferingstart: function () {
                    playerStatus.textContent = "در حال بارگذاری...";
                },


onsubtitlechange: function (duration, text, type, attributes) {
    if (playerEngine !== "avplay" || !playerOpen) return;

    var caption = playerCaptions[selectedSubtitleIndex];

    if (!caption || !caption.isAvplayTrack) return;

    var overlay = document.getElementById("player-subtitle-overlay");

    if (!overlay) return;

    if (avplaySubtitleHideTimer) {
        clearTimeout(avplaySubtitleHideTimer);
        avplaySubtitleHideTimer = null;
    }

    if (String(type) !== "0") {
        overlay.textContent = "";
        overlay.style.display = "none";
        return;
    }

    var subtitleText = String(text || "")
        .replace(/<[^>]*>/g, "")
        .replace(/\r/g, "")
        .trim();

    if (!subtitleText) {
        overlay.textContent = "";
        overlay.style.display = "none";
        return;
    }

    var language = String(
        caption.lang || caption.label || ""
    ).toLowerCase();

    overlay.style.direction =
        /^(fa|fas|per|pe|fa-ir)/.test(language)
            ? "rtl"
            : "ltr";

    overlay.textContent = subtitleText;
    overlay.style.display = "block";

    var hideAfter = parseInt(duration, 10);

    if (!isFinite(hideAfter) || hideAfter <= 0) {
        hideAfter = 4000;
    }

    avplaySubtitleHideTimer = setTimeout(function () {
        overlay.textContent = "";
        overlay.style.display = "none";
        avplaySubtitleHideTimer = null;
    }, hideAfter);

    console.log("[Bisnor AVPlay] Subtitle:", subtitleText);
},


                onbufferingprogress: function (percent) {
                    var progressText = percent + "%";

                    if (playerStatus.textContent !== progressText) {
                        playerStatus.textContent = progressText;
                    }
                },

                onbufferingcomplete: function () {
                    playerStatus.textContent = "";
                },

                oncurrentplaytime: function (currentTime) {
                    if (currentTime > 0 && !seekHoldTimer) {
                        playerStatus.textContent = "";
                        updatePlayerSeekbar(currentTime);

                        if (currentTime - lastProgressSavedTime >= 5000) {
                            lastProgressSavedTime = currentTime;

                            var duration = 0;

                            try {
                                duration = webapis.avplay.getDuration() || 0;
                            } catch (e) { }

                            savePlaybackProgress(currentTime, duration);
                        }
                    }
                },

                onstreamcompleted: function () {
                    var duration = 0;

                    try {
                        duration = webapis.avplay.getDuration() || 0;
                    } catch (e) { }

                    savePlaybackProgress(0, duration);
                    closePlayer();
                },

                onerror: function (error) {
                    playerStatus.textContent = "خطا در پخش ویدئو: " + error;
                    console.log("[Bisnor TV] AVPlay error: " + error);
                }
            });

            webapis.avplay.prepareAsync(
                function () {
                    try {
                        if (!playerOpen) {
                            webapis.avplay.stop();
                            webapis.avplay.close();
                            return;
                        }

                        if (playerEngine === "avplay") {
                            webapis.avplay.play();
                            registerAvPlaySubtitleTracks();
                        } else {
                            var video = getActiveVideo();
                            var result = video.play();

                            if (result && typeof result.catch === "function") {
                                result.catch(function (error) {
                                    console.log("[Bisnor Player] Resume error:", error.message);
                                });
                            }
                        }
                        playerPlaying = true;
                        playerPaused = false;

                        if (startPosition > 0) {
                            webapis.avplay.seekTo(
                                startPosition,
                                function () {
                                    console.log("[Bisnor TV] Resume seek completed");
                                },
                                function (error) {
                                    console.log("[Bisnor TV] Resume seek error: " + error);
                                }
                            );
                        }

                        playerStatus.textContent = "";
                        updatePlayerControls();
                        showPlayerFooter();

                    } catch (e) {
                        playerPlaying = false;
                        playerStatus.textContent = "خطا در شروع پخش.";
                        updatePlayerControls();

                        console.log("[Bisnor TV] Play error: " + e.message);
                    }
                },

                function (error) {
                    playerPlaying = false;
                    playerStatus.textContent = "آماده‌سازی ویدئو ناموفق بود.";
                    updatePlayerControls();

                    console.log("[Bisnor TV] Prepare error: " + error);
                }
            );

        } catch (e) {
            playerPlaying = false;
            playerStatus.textContent = "خطا در راه‌اندازی پخش.";
            updatePlayerControls();

            console.log("[Bisnor TV] Player error: " + e.message);
        }
    }


    function handlePlayerRemote(event) {
        if (!playerOpen) return;

        var key = event.key || "";
        var code = event.keyCode || event.which || 0;

        var isLeft = key === "ArrowLeft" || code === 37;
        var isRight = key === "ArrowRight" || code === 39;
        var isUp = key === "ArrowUp" || code === 38;
        var isDown = key === "ArrowDown" || code === 40;

        var isOK =
            key === "Enter" ||
            key === "Accept" ||
            key === "Select" ||
            code === 13 ||
            code === 23;

        var isBack =
            key === "Escape" ||
            key === "Back" ||
            key === "Backspace" ||
            code === 10009 ||
            code === 461 ||
            code === 27 ||
            code === 8;

        if (subtitleMenuOpen) {
    event.preventDefault();
    event.stopImmediatePropagation();

    if (isLeft) {
        cycleSubtitleTrack(1);
        return;
    }

    if (isRight) {
        cycleSubtitleTrack(-1);
        return;
    }

    if (isOK || isBack || isUp || isDown) {
        closeSubtitleMenu();
        return;
    }

    return;
}

        if (isBack) {
            event.preventDefault();
            event.stopImmediatePropagation();
            closePlayer();
            return;
        }

        if (isUp || isDown) {
    event.preventDefault();
    event.stopImmediatePropagation();

    var footer = document.querySelector(".player-footer");
    var footerVisible = footer && !footer.classList.contains("hidden");

    if (
        isUp &&
        footerVisible &&
        playerCaptions.length
    ) {
        openSubtitleMenu();
        return;
    }

    showPlayerFooter();
    return;
}

        if (isOK) {
            event.preventDefault();
            event.stopImmediatePropagation();

            if (playerPlaying) {
                pausePlayer();
            } else if (playerPaused) {
                resumePlayer();
            }

            return;
        }

        if (isLeft || isRight) {
            event.preventDefault();
            event.stopImmediatePropagation();

            if (playerPlaying) {
                startSeekHold(isRight);
            }

            return;
        }

        event.preventDefault();
        event.stopImmediatePropagation();
    }


    function updatePlayerControls() {
        playerControlsFocus = false;
        playerControlIndex = 0;
    }


    function resumePlayer() {
        if (!playerOpen || !playerPaused || !playerSourceUrl) return;

        try {
            if (playerEngine === "avplay") {
                webapis.avplay.play();
            } else {
                var video = getActiveVideo();
                if (!video) return;

                var result = video.play();

                if (result && typeof result.catch === "function") {
                    result.catch(function (error) {
                        console.log("[Bisnor Player] Resume error:", error.message);
                    });
                }
            }

            playerPaused = false;
            playerPlaying = true;

            document.getElementById("player-status").textContent = "";
            updatePlayerControls();
            showPlayerFooter();

            console.log("[Bisnor TV] Playback resumed");
        } catch (e) {
            console.log("[Bisnor TV] Resume error: " + e.message);
        }
    }

    function pausePlayer() {
        if (!playerOpen || !playerPlaying) return;

        try {
            if (seekHoldTimer) {
                stopSeekHold();
            }

            playerPausedPosition = getPlayerCurrentTime();
            playerSavedDuration = getPlayerDuration();

            if (playerEngine === "avplay") {
                webapis.avplay.pause();
            } else {
                var video = getActiveVideo();
                if (video) video.pause();
            }

            playerPlaying = false;
            playerPaused = true;

            document.getElementById("player-status").textContent = "";
            document.getElementById("player-current-time").textContent =
                formatPlayerTime(playerPausedPosition);
            document.getElementById("player-duration").textContent =
                formatPlayerTime(playerSavedDuration);

            if (playerSavedDuration > 0) {
                document.getElementById("player-seekbar-progress").style.width =
                    (playerPausedPosition / playerSavedDuration * 100) + "%";
            }

            updatePlayerControls();
            showPlayerFooter();

            console.log("[Bisnor TV] Playback paused and frame preserved");
        } catch (e) {
            console.log("[Bisnor Player] Pause error: " + e.message);
        }
    }



    function playMedia(media, useFirstSource, sourceOverride, resumePosition) {
        if (!media || !media.sources || !media.sources.length) {
            alert("لینک پخش برای این عنوان موجود نیست.");
            return;
        }

        var selectedSource = sourceOverride || null;
        var selectedQuality = -1;

        if (!selectedSource) {
            for (var i = 0; i < media.sources.length; i++) {
                var source = media.sources[i];

                if (!source || !source.url) continue;

                if (useFirstSource) {
                    if (!selectedSource) selectedSource = source;
                    continue;
                }

                var qualityLabel = getMovieQualityLabel(source);
                var qualityMatch = qualityLabel.match(/\d+/);
                var quality = qualityMatch ? parseInt(qualityMatch[0], 10) : 0;

                if (!selectedSource || quality > selectedQuality) {
                    selectedQuality = quality;
                    selectedSource = source;
                }
            }
        }

        if (!selectedSource || !selectedSource.url) {
            alert("کیفیت قابل پخش پیدا نشد.");
            return;
        }

        currentPlaybackMedia = activeMedia || media;
        lastProgressSavedTime = 0;

        rememberRecentMedia(currentPlaybackMedia);

        var playerScreen = document.getElementById("player-screen");
        var playerTitle = document.getElementById("player-title");
        var playerQuality = document.getElementById("player-quality");
        var playerStatus = document.getElementById("player-status");

        playerScreen.style.display = "block";

        playerTitle.textContent = media.title;
        playerQuality.textContent = getMovieQualityLabel(selectedSource);

        playerStatus.textContent = "در حال اتصال به سرور پخش...";

        document.getElementById("player-seekbar-progress").style.width = "0%";
        document.getElementById("player-current-time").textContent = "00:00";
        document.getElementById("player-duration").textContent = "00:00";

        playerOpen = true;
        playerPlaying = false;
        playerPaused = false;
        playerSourceUrl = selectedSource.url;
        playerPausedPosition = 0;
        playerSavedDuration = 0;
        playerControlsFocus = false;
        playerControlIndex = 0;

        savePlaybackProgress(resumePosition || 0, 0);

        showPlayerFooter();
        updatePlayerControls();

        startPlayerPlayback(resumePosition || 0);
    }

    function closePlayer() {
        try {
            var currentTime = getPlayerCurrentTime();
            var duration = getPlayerDuration();

            savePlaybackProgress(currentTime, duration);
        } catch (e) {
            console.log("[Bisnor TV] Progress save error:", e.message);
        }

        if (playerEngine === "avplay") {
            stopAvPlayback();
        }

        destroyBrowserPlayer();

        if (seekHoldTimer) {
            clearInterval(seekHoldTimer);
            seekHoldTimer = null;
        }

        hidePlayerFooter();

        document.getElementById("player-screen").style.display = "none";

        playerOpen = false;
        playerPlaying = false;
        playerPaused = false;
        playerSourceUrl = "";
        playerPausedPosition = 0;
        playerSavedDuration = 0;
        playerControlsFocus = false;
        playerControlIndex = 0;
        playerEngine = "";

        updatePlayerControls();
    }

    function moveSearchSelection(direction) {
        var cards = searchResultsContainer.querySelectorAll(".card");
        var currentCard = cards[selectedSearchIndex];

        if (!currentCard) return false;

        var currentRect = currentCard.getBoundingClientRect();
        var currentX = currentRect.left + currentRect.width / 2;
        var currentY = currentRect.top + currentRect.height / 2;

        var bestIndex = -1;
        var bestScore = Infinity;

        for (var i = 0; i < cards.length; i++) {
            if (i === selectedSearchIndex) continue;

            var rect = cards[i].getBoundingClientRect();
            var x = rect.left + rect.width / 2;
            var y = rect.top + rect.height / 2;

            var dx = x - currentX;
            var dy = y - currentY;
            var primary = 0;
            var secondary = 0;

            if (direction === "left") {
                if (dx >= -5) continue;
                primary = Math.abs(dx);
                secondary = Math.abs(dy);
            } else if (direction === "right") {
                if (dx <= 5) continue;
                primary = Math.abs(dx);
                secondary = Math.abs(dy);
            } else if (direction === "up") {
                if (dy >= -5) continue;
                primary = Math.abs(dy);
                secondary = Math.abs(dx);
            } else if (direction === "down") {
                if (dy <= 5) continue;
                primary = Math.abs(dy);
                secondary = Math.abs(dx);
            }

            var score = primary + secondary * 2;

            if (score < bestScore) {
                bestScore = score;
                bestIndex = i;
            }
        }

        if (bestIndex === -1) return false;

        selectedSearchIndex = bestIndex;
        updateSearchSelection();

        return true;
    }

    function handleRemote(event) {
        var key = event.key || "";
        var code = event.keyCode || event.which || 0;

        var isLeft = key === "ArrowLeft" || code === 37;
        var isRight = key === "ArrowRight" || code === 39;
        var isUp = key === "ArrowUp" || code === 38;
        var isDown = key === "ArrowDown" || code === 40;

        var isOK =
            key === "Enter" ||
            key === "Accept" ||
            key === "Select" ||
            code === 13 ||
            code === 23;

        var isBack =
            key === "Escape" ||
            key === "Back" ||
            key === "Backspace" ||
            code === 10009 ||
            code === 461 ||
            code === 27 ||
            code === 8;

        if (searchOpen && code === 65376) {
            searchInput.blur();
            searchMedia(searchInput.value);
            return;
        }
        if (searchOpen) {
            if (isBack) {
                var isBackspace = key === "Backspace" || code === 8;

                if (
                    isBackspace &&
                    searchFocusArea === "input" &&
                    searchInput.value.length > 0
                ) {
                    return;
                }

                event.preventDefault();
                event.stopPropagation();
                closeSearch();
                return;
            }

            if (searchFocusArea === "input") {
                if (isDown && searchResults.length) {
                    searchFocusArea = "results";
                    selectedSearchIndex = 0;
                    updateSearchSelection();

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                if (isOK) {
                    if (document.activeElement !== searchInput) {
                        searchInput.focus();
                    }

                    return;
                }

                return;
            }

            if (searchFocusArea === "results") {
                if (isUp) {
                    var movedUp = moveSearchSelection("up");

                    if (!movedUp) {
                        searchFocusArea = "input";
                        searchInput.focus();
                    }

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                if (isDown) {
                    moveSearchSelection("down");

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                if (isLeft) {
                    moveSearchSelection("left");

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                if (isRight) {
                    moveSearchSelection("right");

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                if (isOK) {
                    openSearchResult(selectedSearchIndex);

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                event.preventDefault();
                event.stopPropagation();
                return;
            }
        }
        if (playerOpen) {
            if (isBack) {
                event.preventDefault();
                event.stopPropagation();
                closePlayer();
                return;
            }

            if (isUp) {
                event.preventDefault();
                event.stopPropagation();
                showPlayerFooter();
                return;
            }

            if (isLeft || isRight) {
                event.preventDefault();
                event.stopPropagation();

                startSeekHold(isRight);
                return;
            }

            return;
        }

        if (detailOpen) {
            if (isBack) {
                event.preventDefault();
                event.stopPropagation();

                if (detailFocusArea === "episodes") {
                    detailFocusArea = "qualities";
                    updateSeriesFocus();
                } else if (detailFocusArea === "qualities") {
                    detailFocusArea = "seasons";
                    updateSeriesFocus();
                } else {
                    closeDetails();
                }

                return;
            }

            var season = seriesSeasons[selectedSeasonIndex];
            var qualities = season ? season.qualities || [] : [];
            var quality = qualities[selectedQualityIndex];
            var episodes = quality ? quality.episodes || [] : [];

            if (detailFocusArea === "movie-qualities") {
                if (isLeft || isRight) {
                    var nextMovieQuality = selectedMovieQualityIndex + (isLeft ? 1 : -1);

                    if (nextMovieQuality >= 0 && nextMovieQuality < movieSources.length) {
                        selectedMovieQualityIndex = nextMovieQuality;
                    }

                    updateMovieQualityFocus();

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                if (isDown) {
                    detailFocusArea = "buttons";
                    detailButtonSelected = 0;

                    updateMovieQualityFocus();

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                if (isOK) {
                    event.preventDefault();
                    event.stopPropagation();

                    if (movieSources[selectedMovieQualityIndex]) {
                        playMedia(
                            activeMedia,
                            false,
                            movieSources[selectedMovieQualityIndex],
                        );
                    }

                    return;
                }

                event.preventDefault();
                event.stopPropagation();
                return;
            }

            if (isOK && detailFocusArea === "episodes") {
                event.preventDefault();
                event.stopPropagation();

                var selectedEpisode = episodes[selectedEpisodeIndex];

                if (
                    !selectedEpisode ||
                    !selectedEpisode.sources ||
                    !selectedEpisode.sources.length
                ) {
                    alert("لینک پخش این قسمت موجود نیست.");
                    return;
                }

                activeMedia.lastSeasonTitle = season.title;
                activeMedia.lastQualityTitle = quality.title;
                activeMedia.lastEpisodeTitle = selectedEpisode.title;
                activeMedia.lastEpisodeIndex = selectedEpisodeIndex;

                var episodeMedia = {
                    title: activeMedia.title + " - " + selectedEpisode.title,
                    sources: selectedEpisode.sources,
                };

                playMedia(episodeMedia, true);
                return;
            }

            if (detailFocusArea === "seasons") {
                if (isLeft || isRight) {
                    var nextSeason = selectedSeasonIndex + (isLeft ? 1 : -1);

                    if (nextSeason >= 0 && nextSeason < seriesSeasons.length) {
                        selectedSeasonIndex = nextSeason;
                        updateSeriesFocus();
                    }

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                if (isUp || isDown) {
                    var seasonTarget = moveSelectorGridSelection(
                        seasonList,
                        selectedSeasonIndex,
                        isUp ? "up" : "down",
                    );

                    if (seasonTarget >= 0) {
                        selectedSeasonIndex = seasonTarget;
                        updateSeriesFocus();
                    }

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                if (isOK) {
                    selectSeriesSeason(selectedSeasonIndex);
                    detailFocusArea = "qualities";
                    updateSeriesFocus();

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }
            }

            if (detailFocusArea === "qualities") {
                if (isLeft || isRight) {
                    var nextQuality = selectedQualityIndex + (isLeft ? 1 : -1);

                    if (nextQuality >= 0 && nextQuality < qualities.length) {
                        selectedQualityIndex = nextQuality;
                        updateSeriesFocus();
                    }

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                if (isUp || isDown) {
                    var qualityTarget = moveSelectorGridSelection(
                        qualityList,
                        selectedQualityIndex,
                        isUp ? "up" : "down",
                    );

                    if (qualityTarget >= 0) {
                        selectedQualityIndex = qualityTarget;
                        updateSeriesFocus();
                    }

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                if (isOK) {
                    selectSeriesQuality(selectedQualityIndex);
                    detailFocusArea = "episodes";
                    updateSeriesFocus();

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }
            }
            if (detailFocusArea === "episodes") {
                if (isLeft || isRight) {
                    var nextEpisode = selectedEpisodeIndex + (isLeft ? 1 : -1);

                    if (nextEpisode >= 0 && nextEpisode < episodes.length) {
                        selectedEpisodeIndex = nextEpisode;
                    }

                    updateSeriesFocus();

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                if (isUp) {
                    var movedEpisodeUp = moveEpisodeSelection("up");

                    if (!movedEpisodeUp) {
                        detailFocusArea = "qualities";
                        updateSeriesFocus();
                    }

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                if (isDown) {
                    var movedEpisodeDown = moveEpisodeSelection("down");

                    if (!movedEpisodeDown) {
                        detailFocusArea = "buttons";
                        detailButtonSelected = 0;
                        updateSeriesFocus();
                    }

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }
            }

            if (detailFocusArea === "buttons") {
                var hasContinue = continueButton.style.display !== "none";

                if (isLeft || isRight) {
                    if (hasContinue) {
                        detailButtonSelected = detailButtonSelected === 0 ? 1 : 0;
                        updateDetailsSelection();
                    }

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                if (isUp && activeMedia) {
                    if (activeMedia.type === "serie") {
                        if (episodes.length) {
                            detailFocusArea = "episodes";
                        } else if (qualities.length) {
                            detailFocusArea = "qualities";
                        } else if (seriesSeasons.length) {
                            detailFocusArea = "seasons";
                        }

                        updateSeriesFocus();
                    } else if (movieSources.length) {
                        detailFocusArea = "movie-qualities";
                        updateMovieQualityFocus();
                    }

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                if (isOK) {
                    event.preventDefault();
                    event.stopPropagation();

                    if (hasContinue && detailButtonSelected === 0) {
                        continueWatching();
                    } else {
                        closeDetails();
                    }

                    return;
                }
            }

            event.preventDefault();
            event.stopPropagation();
            return;
        }

        if (selectedRow === 0 && ROWS[selectedRow].key === "recent") {
            if (recentDeleteFocused) {
                if (isUp || isBack) {
                    recentDeleteFocused = false;
                    updateSelection();

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                if (isOK) {
                    deleteRecentMedia(selected);

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                if (isLeft || isRight) {
                    var nextRecent = selected + (isLeft ? 1 : -1);

                    if (nextRecent >= 0 && nextRecent < dataByRow.recent.length) {
                        selected = nextRecent;
                        updateSelection();
                    }

                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }

                if (isDown) {
                    recentDeleteFocused = false;
                }
            } else if (isDown && dataByRow.recent.length) {
                recentDeleteFocused = true;
                updateSelection();

                event.preventDefault();
                event.stopPropagation();
                return;
            }
        }

        if (isBack) return;

        if (isLeft || isRight) {
            if (heroSelected) {
                heroActionSelected = heroActionSelected === 0 ? 1 : 0;
                updateSelection();

                event.preventDefault();
                event.stopPropagation();
                return;
            }

            var list = currentList();
            var next = selected + (isLeft ? 1 : -1);

            if (next >= 0 && next < list.length) {
                selected = next;
            }

            event.preventDefault();
            event.stopPropagation();

            updateSelection();
            return;
        }

        if (isUp || isDown) {
            if (heroSelected && isDown) {
                heroSelected = false;
                selectedRow = 0;
                selected = 0;

                updateSelection();
            } else if (
                !heroSelected &&
                isUp &&
                selectedRow === (dataByRow.recent.length ? 0 : 1)
            ) {
                heroSelected = true;
                recentDeleteFocused = false;

                updateSelection();

                document.getElementById("app").scrollTop = 0;
            } else if (!heroSelected) {
                var targetRow = selectedRow + (isDown ? 1 : -1);

                if (targetRow >= 0 && targetRow < ROWS.length) {
                    selectNearestInRow(targetRow);
                }
            }

            event.preventDefault();
            event.stopPropagation();
            return;
        }

        if (isOK) {
            event.preventDefault();
            event.stopPropagation();

            if (heroSelected) {
                if (heroActionSelected === 0) {
                    openDetails(heroMedia);
                } else {
                    openSearch();
                }
            } else {
                openDetails(currentMedia());
            }

            return;
        }
    }

    heroOpen.addEventListener("click", function () {
        openDetails(heroMedia);
    });

    backButton.addEventListener("click", function () {
        closeDetails();
    });

    continueButton.addEventListener("click", function () {
        continueWatching();
    });

    document.addEventListener("keydown", handlePlayerRemote, true);

    document.addEventListener("keydown", handleRemote, true);
    document.addEventListener(
        "keyup",
        function (event) {
            if (!playerOpen || !seekHoldTimer) return;

            var key = event.key || "";
            var code = event.keyCode || event.which || 0;

            if (
                key === "ArrowLeft" ||
                key === "ArrowRight" ||
                code === 37 ||
                code === 39
            ) {
                event.preventDefault();
                event.stopPropagation();
                stopSeekHold();
            }
        },
        true,
    );
    document.body.focus();

    loadHome();
    updateSelection();

})();
