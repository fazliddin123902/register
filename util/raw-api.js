const fs = require("fs");
const path = require("path");

const directoryPath = path.join(__dirname, "../domains");
const outputDir = path.join(__dirname, "../raw-api");
const outputFile = path.join(outputDir, "v2.json");

const internal = require(path.join(__dirname, "internal.json"));
const reserved = require(path.join(__dirname, "reserved.json"));

function buildData() {
    if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
    }

    const v2 = [];

    for (const subdomain of internal) {
        v2.push({
            domain: `${subdomain}.is-a.dev`,
            subdomain: subdomain,
            owner: {
                username: "is-a-dev"
            },
            records: {
                CNAME: "internal.is-a.dev"
            },
            internal: true
        });
    }

    for (const subdomain of reserved) {
        v2.push({
            domain: `${subdomain}.is-a.dev`,
            subdomain: subdomain,
            owner: {
                username: "is-a-dev"
            },
            records: {
                URL: "https://is-a.dev/reserved"
            },
            reserved: true
        });
    }

    const files = fs.readdirSync(directoryPath).filter((file) => file.endsWith(".json"));

    for (const file of files) {
        const filePath = path.join(directoryPath, file);
        const name = path.parse(file).name;

        let item;

        try {
            item = JSON.parse(fs.readFileSync(filePath, "utf8"));
        } catch (err) {
            throw new Error(`Failed to read/parse domain file "${file}": ${err.message}`);
        }

        if (!item || typeof item !== "object") {
            throw new Error(`Invalid domain file "${file}": expected a JSON object`);
        }

        if (!item.owner || typeof item.owner !== "object") {
            throw new Error(`Invalid domain file "${file}": missing "owner" object`);
        }

        if (!item.records || typeof item.records !== "object") {
            throw new Error(`Invalid domain file "${file}": missing "records" object`);
        }

        delete item.owner.email;

        const itemV2 = {
            domain: `${name}.is-a.dev`,
            subdomain: name,
            owner: item.owner,
            records: item.records
        };

        if (item.redirect_config) itemV2.redirect_config = item.redirect_config;
        if (item.proxied) itemV2.proxied = item.proxied;

        v2.push(itemV2);
    }

    v2.sort((a, b) => a.domain.localeCompare(b.domain));

    try {
        fs.writeFileSync(outputFile, JSON.stringify(v2));
    } catch (err) {
        throw new Error(`Failed to write "${outputFile}": ${err.message}`);
    }

    return v2.length;
}

try {
    const count = buildData();
    console.log(`Wrote ${count} entries to ${outputFile}`);
} catch (err) {
    console.error(err.message);
    process.exit(1);
}
