# Spectra Studio portfolio — static site for Coolify / Docker
FROM nginx:1.27-alpine

# Remove default page
RUN rm -rf /usr/share/nginx/html/*

# App files
COPY index.html robots.txt /usr/share/nginx/html/
COPY css/ /usr/share/nginx/html/css/
COPY js/ /usr/share/nginx/html/js/
COPY assets/ /usr/share/nginx/html/assets/
COPY projects/ /usr/share/nginx/html/projects/
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
