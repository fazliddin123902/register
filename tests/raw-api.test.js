const t = require("ava");

const { buildInternalEntry, buildReservedEntry, transformDomainEntry, buildBaseEntries } = require("../util/raw-api");

const internalDomains = require("../util/internal.json");
const reservedDomains = require("../util/reserved.json");

t("buildInternalEntry returns an is-a-dev owned internal CNAME entry", (t) => {
    const entry = buildInternalEntry("example");

    t.deepEqual(entry, {
        domain: "example.is-a.dev",
        subdomain: "example",
        owner: { username: "is-a-dev" },
        records: { CNAME: "internal.is-a.dev" },
        internal: true
    });
});

t("buildReservedEntry returns an is-a-dev owned reserved URL entry", (t) => {
    const entry = buildReservedEntry("admin");

    t.deepEqual(entry, {
        domain: "admin.is-a.dev",
        subdomain: "admin",
        owner: { username: "is-a-dev" },
        records: { URL: "https://is-a.dev/reserved" },
        reserved: true
    });
});

t("transformDomainEntry derives domain and subdomain from the file name", (t) => {
    const entry = transformDomainEntry("cool.json", {
        owner: { username: "someone" },
        records: { CNAME: "someone.github.io" }
    });

    t.is(entry.domain, "cool.is-a.dev");
    t.is(entry.subdomain, "cool");
});

t("transformDomainEntry handles nested subdomain file names", (t) => {
    const entry = transformDomainEntry("blog.cool.json", {
        owner: { username: "someone" },
        records: { A: ["1.2.3.4"] }
    });

    t.is(entry.domain, "blog.cool.is-a.dev");
    t.is(entry.subdomain, "blog.cool");
});

t("transformDomainEntry strips the owner email", (t) => {
    const entry = transformDomainEntry("cool.json", {
        owner: { username: "someone", email: "someone@example.com" },
        records: { CNAME: "someone.github.io" }
    });

    t.false("email" in entry.owner);
    t.is(entry.owner.username, "someone");
});

t("transformDomainEntry only keeps the whitelisted fields by default", (t) => {
    const entry = transformDomainEntry("cool.json", {
        owner: { username: "someone" },
        records: { CNAME: "someone.github.io" },
        internal: true,
        reserved: true,
        somethingElse: "nope"
    });

    t.deepEqual(Object.keys(entry).sort(), ["domain", "owner", "records", "subdomain"]);
});

t("transformDomainEntry includes redirect_config when present", (t) => {
    const redirectConfig = { redirect_paths: true, custom_paths: { "/x": "https://example.com" } };
    const entry = transformDomainEntry("cool.json", {
        owner: { username: "someone" },
        records: { URL: "https://example.com" },
        redirect_config: redirectConfig
    });

    t.deepEqual(entry.redirect_config, redirectConfig);
});

t("transformDomainEntry includes proxied only when truthy", (t) => {
    const proxied = transformDomainEntry("cool.json", {
        owner: { username: "someone" },
        records: { A: ["1.2.3.4"] },
        proxied: true
    });
    t.true(proxied.proxied);

    const notProxied = transformDomainEntry("cool.json", {
        owner: { username: "someone" },
        records: { A: ["1.2.3.4"] },
        proxied: false
    });
    t.false("proxied" in notProxied);
});

t("buildBaseEntries lists every internal domain first, then every reserved domain", (t) => {
    const base = buildBaseEntries();

    t.is(base.length, internalDomains.length + reservedDomains.length);

    const internalPart = base.slice(0, internalDomains.length);
    const reservedPart = base.slice(internalDomains.length);

    t.deepEqual(internalPart.map((e) => e.subdomain), internalDomains);
    t.deepEqual(reservedPart.map((e) => e.subdomain), reservedDomains);

    t.true(internalPart.every((e) => e.internal === true && e.records.CNAME === "internal.is-a.dev"));
    t.true(reservedPart.every((e) => e.reserved === true && e.records.URL === "https://is-a.dev/reserved"));
});
