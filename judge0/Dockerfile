# Gap Check Judge0 image: Judge0 CE 1.13.1 + Node.js 22.20.0 + Express 4.21.2.
#
# Why: Judge0 CE only ships Node.js 12.14, which rejects syntax the modules
# teach. The base image is Debian buster (glibc 2.28), the minimum Node 22
# supports. Both judge0-server (wait=true submissions) and judge0-workers
# (queued submissions) execute code, so both use this image.
#
# The sandbox has no network, not even loopback (ENETUNREACH), so the Express
# drivers in server/src/judge/drivers call the app in-process ("inject").
FROM judge0/judge0:1.13.1

ARG NODE_VERSION=22.20.0
ARG EXPRESS_VERSION=4.21.2

USER root

RUN set -eux; \
    cd /tmp; \
    tarball="node-v${NODE_VERSION}-linux-x64.tar.xz"; \
    curl -fsSLO "https://nodejs.org/dist/v${NODE_VERSION}/${tarball}"; \
    curl -fsSLO "https://nodejs.org/dist/v${NODE_VERSION}/SHASUMS256.txt"; \
    grep " ${tarball}\$" SHASUMS256.txt | sha256sum -c -; \
    mkdir -p "/usr/local/node-${NODE_VERSION}"; \
    tar -xJf "${tarball}" -C "/usr/local/node-${NODE_VERSION}" --strip-components=1; \
    rm -f "${tarball}" SHASUMS256.txt; \
    "/usr/local/node-${NODE_VERSION}/bin/node" --version

RUN set -eux; \
    export PATH="/usr/local/node-${NODE_VERSION}/bin:${PATH}"; \
    mkdir -p /usr/local/judge-libs; \
    npm install --prefix /usr/local/judge-libs --omit=dev --no-audit --no-fund "express@${EXPRESS_VERSION}"; \
    rm -rf /root/.npm; \
    chmod -R a+rX /usr/local/judge-libs

# Register the language: seeds.rb runs on every server start and rebuilds the
# languages table from @languages, so the extra file is required after the stock lists.
COPY gapcheck_languages.rb /api/db/languages/gapcheck.rb
RUN set -eux; \
    sed -i "/require_relative 'languages\/active'/a require_relative 'languages/gapcheck'" /api/db/seeds.rb; \
    grep -q "languages/gapcheck" /api/db/seeds.rb

USER judge0
