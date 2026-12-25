---json
{
  "slug": "tile-game",
  "name": "Cherry maze",
  "group": "games",
  "summary": "A small maze game in C: eat every cherry, then leave through the door. It checks that a map can be won before the window opens.",
  "stack": ["C", "X11", "MiniLibX"],
  "url": "",
  "status": "published",
  "sort": 52
}
---
![The maze from above. Blue walls, white dots, a yellow player with an open mouth, six cherries and a closed door on the right.](/shots/projects/tile-game.webp#1600x832 "Thirty moves in. Six cherries are left, so the door is still closed.")

You walk with the arrow keys and the game counts your moves. The door opens when the last cherry is gone. [Watch a whole game](/shots/projects/tile-game-play.webp), 134 moves long.

A map is a text file. `1` is a wall, `0` is floor, `P` is the player, `C` is a cherry and `E` is the door:

```text title="closed.ber"
11111111
1P01C0E1
11111111
```

## Can this map be won?

Not this one, because a wall stands between the player and the cherry. The game should notice that before anybody starts to walk. So it makes a copy of the map and floods it, starting where the player stands:

```c title="check_path.c, the part that matters"
    if (map[y][x] == '1' || map[y][x] == 'A')
        return ;
    map[y][x] = 'A';
    flood_fill(map, x + 1, y);
    flood_fill(map, x - 1, y);
    flood_fill(map, x, y + 1);
    flood_fill(map, x, y - 1);
```

Every call marks one square with an `A` and tries the four squares around it. Walls stop it, and so do squares that are already marked. This is called a flood fill. A `C` or an `E` that is still on the copy afterwards is a place nobody can reach.

```console
$ ./game closed.ber
Error
No valid path to collectibles or exit
free(): double free detected in tcache 2
```

## What is still wrong

The answer is right, but the last line is a bug. While the check walks over the copy, it gives each finished row back to the system. When it then refuses the map, it gives the same rows back again, and the program is stopped for it. Freeing the copy once, at the end, is enough.

## What it teaches

The order of the checks matters. The outer wall is checked before the flood starts, because only a closed wall keeps the flood inside the map.
