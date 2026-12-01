function registerContentSlug(value, fileName, slugs) {
    const raw = value ?? fileName.slice(0, -3);
    if (typeof raw !== "string" || !raw.trim()) {
        throw new Error("\`slug\` must be a non-empty string");
    }

    const slug = raw.trim().replace(/[^a-z0-9-_]/gi, "-").toLowerCase();
    const previousFile = slugs.get(slug);
    if (previousFile) {
        throw new Error(`slug "${slug}" is already used by ${previousFile}`);
    }

    slugs.set(slug, fileName);
    return slug;
}

module.exports = { registerContentSlug };
