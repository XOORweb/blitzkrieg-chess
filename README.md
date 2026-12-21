## This is a website for the Blitzkrieg Chess Modification
You can try it out currently at https://blitzkrieg-chess.x0or.workers.dev/

# Blitzkrieg Chess Rules
A variation of chess, devised to be more enjoyable and closer to reality.
*If a rule isn't listed here, it does not exist.*
## 1. Objective of the Game

You win if any of the following occurs:

1. **You capture the opponent's King.** The King can be captured just like any other piece (see section 3).
2. **You force the opponent into a state with no legal moves (stalemate).** If the player whose turn it is cannot make any legal move, the *other* player wins
3. **The opponent's King is left with no other pieces.** A player whose King is the only remaining piece loses immediately.
4. **The opponent's King moves ten times total without making a capture while having five or fewer other pieces.** That player loses. 

The game ends in a draw only according to the rules described in section 4.

## 2. Board Setup

- An 8x8 board, consisting of sixty-four squares of alternating colors (white and black).
- The columns are numbered (a through h), and the rows are numbered (1 through 8).
- Each side has sixteen pieces: one King, one Queen, two Rooks, two Bishops, two Knights, and eight Pawns.
- **White** (on the lower side, ranks 1 and 2): Rooks on a1 and h1, Knights on b1 and g1, Bishops on c1 and f1, the Queen on d1 (on a square of her own color), and the King on e1. Eight pawns on rank 2.
- **Black** (at the top, on ranks 7 and 8): the arrangement is a mirror image of the previous one
- **White moves first**, then the players take turns. When it is your turn, you must make a move


## 3. Movement of the Pieces
| King    | One square in any direction (including diagonally). Like other pieces, it can be captured, see the rules of that below.
| Queen   | Any number of squares in a straight line: horizontally, vertically, or diagonally.
| Rook    | Any number of squares horizontally or vertically.
| Bishop  | Any number of squares diagonally.
| Knight  | Moves in an L-shape: two squares in one direction, then one square at a right angle. It jumps over other pieces.
| Pawns   | See below. |

**Pawns**
- A pawn moves one square forward, provided the square is empty
- If a pawn stands next to a friendly piece (vertically or horizontally), it may also step one square sideways onto an empty square.
- From its starting position, it may advance two squares, provided both squares are empty.
- It captures an enemy one square diagonally forward, or if an enemy figure is horizontally close from it, it can capture it by moving diagonally above it (El passant)
- If a pawn crosses the second or the seventh row, it can capture diagonally backwards
- If a pawn reaches first squares of opponents sides (row 8, or 1, depends on the side of the pawn), it can get promoted to any piece, except the king and the queen by the player choosing

**The king**

In standard chess, if a King is placed in "checkmate" (meaning it has no escape), you win immediately; here, however, the situation is slightly different.

- **The King can be captured** just like any other piece. If the opponent's King is captured, the game ends immediately, resulting in a win.
- **No move is prohibited due to threats against the King.** The King may move into a square that is under attack by the opponent. Any piece may be moved, even if doing so exposes one's own King to the risk of capture.
- **When your King is under attack,** you may respond in any way you choose, by moving any of your pieces, even one that ignores the threat. If you fail to remove the danger, the opponent will capture your King on their turn, and you will lose the game (unless, for some reason, they choose not to)
- **The King alone leads to defeat.** If a player has no pieces remaining other than the King, they lose the game immediately. 
- **If a player moves their King ten times** without capturing any piece during any of those moves, that player loses. If the King captures a piece, the move count resets to the beginning. This rule applies only when the player has five or fewer pieces besides the King; earlier King moves are not counted.

## 4. Draw

- **If fifty consecutive moves are made by both sides without any piece being captured**, the game is declared a draw.
- **Draw by agreement:** A player may offer a draw to their opponent at any time.

## 5. Timer
In standard chess (whether in blitz or rapid games), a clock is used; here, however, a clock is not required, though it is not prohibited.
- **Each player is allotted three minutes at the start.** While a player considers their move, time elapses; once the move is completed, the clock switches to measure the opponent's time.
- **Whenever an opponent's piece is captured, thirty seconds are added to the player's time.**
- **When a player's time runs out, they must forfeit ten turns (moves); subsequently, one minute is added to their time.**
