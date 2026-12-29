# The server and the page are built beforehand on the developer's computer (build/server-linux, dist/): neither compiler is needed here.
FROM alpine:3.23
RUN adduser -D -H player
COPY build/server-linux /server
COPY --chown=player dist /dist
USER player
EXPOSE 8080
CMD ["/server", "--port", "8080", "--dir", "/dist"]
