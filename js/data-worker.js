
function firstValue(obj, keys, fallback) {
    if (!obj || typeof obj !== "object") return fallback;

    for (var i = 0; i < keys.length; i++) {
        var value = obj[keys[i]];
        if (value !== undefined && value !== null && value !== "") return value;
    }

    return fallback;
}

function valueText(value) {
    if (value === undefined || value === null) return "";

    if (Array.isArray(value)) {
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

    if (result.indexOf("//") === 0) {
        result = "https:" + result;
    }

    return result;
}

function extractArray(data) {
    if (Array.isArray(data)) return data;
    if (!data || typeof data !== "object") return [];

    var keys = ["data", "results", "items", "movies", "series"];

    for (var i = 0; i < keys.length; i++) {
        if (data[keys[i]] !== undefined) {
            var found = extractArray(data[keys[i]]);
            if (found.length) return found;
        }
    }

    return [];
}

function cleanMedia(raw, type) {
    if (!raw || typeof raw !== "object") return null;

    var title = valueText(firstValue(raw, ["title", "name", "fa_title"], ""));
    if (!title) return null;

    var score = parseFloat(valueText(firstValue(raw, [
        "imdb", "imdb_rating", "rating"
    ], 0))) || 0;

    var mediaType = String(raw.type || type || "movie").toLowerCase();

    return {
        id: firstValue(raw, ["id", "movie_id", "serie_id"], title),
        type: mediaType === "serie" ? "serie" : "movie",
        title: title,
        description: valueText(firstValue(raw, [
            "description", "summary", "story"
        ], "")),
        year: valueText(firstValue(raw, [
            "year", "release_year", "publish_year"
        ], "")),
        genre: valueText(firstValue(raw, [
            "genre", "genres", "category", "categories"
        ], "")),
        imdb: score,
        image: getImage(firstValue(raw, [
            "image", "poster", "poster_url", "thumbnail"
        ], "")),
        cover: getImage(firstValue(raw, [
            "cover", "cover_url"
        ], "")),
        backdrop: getImage(firstValue(raw, [
            "backdrop", "backdrop_url", "backdrop_image",
            "banner", "banner_url", "background",
            "background_url", "landscape", "landscape_url",
            "large_image", "big_image"
        ], "")),
        sources: Array.isArray(raw.sources) ? raw.sources : []
    };
}

self.onmessage = function (event) {
    var message = event.data;

    try {
        var parsed = JSON.parse(message.raw);
        var source = extractArray(parsed);
        var result = [];

        for (var i = 0; i < source.length; i++) {
            var media = cleanMedia(source[i], message.type);
            if (media) result.push(media);
        }

        self.postMessage({
            id: message.id,
            result: result
        });
    } catch (error) {
        self.postMessage({
            id: message.id,
            error: error.message || "خطا در پردازش اطلاعات"
        });
    }
};
