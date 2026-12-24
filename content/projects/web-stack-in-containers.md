---json
{
  "slug": "web-stack-in-containers",
  "name": "Web stack in containers",
  "group": "systems",
  "summary": "WordPress, its database and six services around it, each in a container of its own.",
  "stack": ["Docker Compose", "NGINX", "MariaDB", "Redis", "WordPress"],
  "url": "",
  "status": "published",
  "sort": 36
}
---
Every service is built from its own Dockerfile and started by one Compose file.

- NGINX answers on port 443 with TLS 1.2 or 1.3 and passes visitors on to PHP.
- MariaDB and Redis publish no port at all, so only the other containers can reach them.
- Passwords come from Docker secrets, not from the Compose file.
- Next to them run an FTP server, Adminer, a static site and Portainer.
