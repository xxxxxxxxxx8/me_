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

![A terminal. Compose lists the eight services. Two of them run: Redis without a public port, and the static site on port 8081. A connection to Redis from my computer is refused. From inside the static site container the port is open, but Redis asks for a password.](/shots/projects/web-stack.webp#1039x618 "Two of the eight services, started for this picture. Redis can only be reached from another container.")

The first command reads the real Compose file. For this picture I started only two services, on my own computer.

- NGINX answers on port 443 with TLS 1.2 or 1.3 and passes visitors on to PHP.
- MariaDB and Redis publish no port at all, so only the other containers can reach them.
- Next to them run an FTP server, Adminer, a static site and Portainer.

## What I would change

- The passwords of the database and of WordPress come from Docker secrets. FTP and Redis still have fixed passwords in their own build files, and the FTP container ignores the secret it is given.
- Redis runs, but WordPress isn't set up to use it as a cache yet.
- `make fclean` and `make re` run `docker system prune -a --volumes -f`. That deletes every stopped container, unused image and unused volume on the computer, not only the ones of this project.
