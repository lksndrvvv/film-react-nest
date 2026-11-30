FROM nginx:stable-alpine AS configuration
COPY default.conf /default.conf

FROM nginx:stable-alpine AS runtime
COPY --from=configuration /default.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
