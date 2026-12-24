---json
{
  "slug": "3d-maze",
  "name": "3D maze",
  "group": "games",
  "summary": "A 3D maze drawn without a 3D library, one column of pixels at a time, the way Wolfenstein 3D did it in 1992.",
  "stack": ["C", "X11", "WebAssembly"],
  "url": "",
  "status": "published",
  "sort": 50
}
---
![A corridor of dark stone and lit panels, seen from the inside of the maze.](/shots/projects/maze.webp#720x405 "Every strip of wall is one ray.")

Every column of the window sends out a ray, 1920 of them across a 60 degree view. A ray jumps from one grid line to the next until it meets a wall. A near wall becomes a tall strip and a far wall a short one. [Watch a walk through the maze](/shots/projects/maze-walk.webp).

- Maps are plain text files, and a map whose walls don't close is refused.
- The same C code runs in a browser, compiled to WebAssembly.

Made with one other person.
