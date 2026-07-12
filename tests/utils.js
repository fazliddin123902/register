const fs = require("fs-extra");
const path = require("path");

const domainsPath = path.resolve("domains");

// Regex shared across multiple test suites.
const hostnameRegex = /^(?=.{1,253}$)(?:(?:[_a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)\.)+[a-zA-Z]{2,63}$/;

// Strip the ".json" extension from a domain file name.
function subdomainFromFile(file) {
    return file.replace(/\.json$/, "");
}

// List all domain JSON files in the domains directory.
function getDomainFiles() {
    return fs.readdirSync(domainsPath).filter((file) => file.endsWith(".json"));
}

const domainCache = {};

// Read (and cache) the data for a domain. Accepts either a subdomain
// ("foo") or a file name ("foo.json").
function getDomainData(nameOrFile) {
    const subdomain = subdomainFromFile(nameOrFile);

    if (domainCache[subdomain]) {
        return domainCache[subdomain];
    }

    try {
        const data = fs.readJsonSync(path.join(domainsPath, `${subdomain}.json`));
        domainCache[subdomain] = data;
        return data;
    } catch (error) {
        throw new Error(`Failed to read JSON for ${subdomain}: ${error.message}`);
    }
}

module.exports = {
    domainsPath,
    hostnameRegex,
    subdomainFromFile,
    getDomainFiles,
    getDomainData
};
