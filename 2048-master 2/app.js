document.addEventListener("DOMContentLoaded", () => {
    const gridDisplay = document.querySelector(".grid")
    const scoreDisplay = document.querySelector("#score")          // the SVG
    const scoreText = scoreDisplay.querySelector("text")           // its <text>
    const resultDisplay = document.querySelector("#result")
    const width = 4
    const SLIDE_MS = 130 // keep in sync with the CSS transition duration

    const squares = []
    let score = 0
    let gameOver = false
    let busy = false

    const tileImages = {
        2: "signal-2026-11-13-22-18-44-479_002.jpg",
        4: "signal-2026-11-13-22-18-44-479_003.jpg",
        8: "signal-2026-11-13-22-18-44-479_004.jpg",
        16: "signal-2026-11-13-22-18-44-479_005.jpg",
        32: "signal-2026-11-13-22-18-44-479_006.jpg",
        64: "signal-2026-11-13-22-18-44-479_008.jpg",
        128: "signal-2026-11-13-22-18-44-479_009.jpg",
        256: "signal-2026-11-13-22-18-44-479_010.jpg",
        512: "signal-2026-11-13-22-18-44-479_011.jpg",
        1024: "signal-2026-11-13-22-18-44-479_012.jpg",
        2048: "signal-2026-11-13-22-18-44-479.jpg"
    }

    // warm the cache so tiles don't flash blank the first time a value appears
    Object.values(tileImages).forEach(src => {
        const img = new Image()
        img.src = src
    })

    // "url('')" would resolve to the page itself, so use "none" for empty squares
    function imageFor(value) {
        return tileImages[value] ? `url('${tileImages[value]}')` : "none"
    }

    function getValue(i) {
        return parseInt(squares[i].textContent, 10) || 0
    }

    function setValue(i, value) {
        squares[i].textContent = value
    }

    // create the playing board
    function createBoard() {
        for (let i = 0; i < width * width; i++) {
            const square = document.createElement("div")
            square.textContent = 0
            gridDisplay.appendChild(square)
            squares.push(square)
        }
        generate()
        generate()
        addColours()
        updateScore()
    }

    // place a 2 in a random empty square and return its index (-1 if full)
    function generate() {
        const empty = []
        for (let i = 0; i < squares.length; i++) {
            if (getValue(i) === 0) empty.push(i)
        }
        if (empty.length === 0) return -1
        const pick = empty[Math.floor(Math.random() * empty.length)]
        setValue(pick, 2)
        return pick
    }

    // Each line lists board indices ordered from the edge the tiles slide towards
    function getLines(direction) {
        const lines = []
        for (let n = 0; n < width; n++) {
            if (direction === "left") lines.push([0, 1, 2, 3].map(k => n * width + k))
            if (direction === "right") lines.push([3, 2, 1, 0].map(k => n * width + k))
            if (direction === "up") lines.push([0, 1, 2, 3].map(k => n + k * width))
            if (direction === "down") lines.push([3, 2, 1, 0].map(k => n + k * width))
        }
        return lines
    }

    // Slides the board and records where each moving tile started
    function move(direction) {
        const moves = []
        const merged = []
        for (const line of getLines(direction)) {
            const tiles = line
                .map(idx => ({ idx, value: getValue(idx) }))
                .filter(t => t.value !== 0)

            const result = []
            for (let k = 0; k < tiles.length; k++) {
                if (k + 1 < tiles.length && tiles[k].value === tiles[k + 1].value) {
                    const value = tiles[k].value * 2
                    result.push({ value, sources: [tiles[k], tiles[k + 1]] })
                    score += value
                    k++
                } else {
                    result.push({ value: tiles[k].value, sources: [tiles[k]] })
                }
            }

            line.forEach((target, k) => {
                const item = result[k]
                if (!item) {
                    setValue(target, 0)
                    return
                }
                setValue(target, item.value)
                item.sources.forEach(src => {
                    if (src.idx !== target) {
                        moves.push({ from: src.idx, to: target, value: src.value })
                    }
                })
                if (item.sources.length === 2) merged.push(target)
            })
        }
        return { moves, merged }
    }

    // Draws a sliding copy of each moving tile from its old square to its new one
    function animateMoves(moves) {
        moves.forEach(m => {
            const from = squares[m.from]
            const to = squares[m.to]
            const ghost = document.createElement("div")
            ghost.className = "tile-ghost"
            ghost.style.width = from.offsetWidth + "px"
            ghost.style.height = from.offsetHeight + "px"
            ghost.style.backgroundImage = imageFor(m.value)
            ghost.style.left = from.offsetLeft + "px"
            ghost.style.top = from.offsetTop + "px"
            gridDisplay.appendChild(ghost)

            // two frames so the starting position is painted before the transition
            requestAnimationFrame(() => requestAnimationFrame(() => {
                ghost.style.left = to.offsetLeft + "px"
                ghost.style.top = to.offsetTop + "px"
            }))
            setTimeout(() => ghost.remove(), SLIDE_MS + 20)
        })

        // hide the static copies at the old squares so no tile is drawn twice
        moves.forEach(m => {
            squares[m.from].style.backgroundImage = "none"
        })
    }

    function popSquare(i) {
        const sq = squares[i]
        sq.classList.remove("pop")
        void sq.offsetWidth // restart the animation if it is already running
        sq.classList.add("pop")
        setTimeout(() => sq.classList.remove("pop"), 200)
    }

    // 70 user units per digit: the glyph is stretched horizontally to fill
    // them, and the viewBox grows with the number of digits so the score
    // widens dynamically while MOKA shrinks to make room.
    const SCORE_DIGIT_W = 70

    function updateScore() {
        const str = String(score)
        const w = str.length * SCORE_DIGIT_W
        scoreDisplay.setAttribute("viewBox", `0 0 ${w} 100`)
        scoreDisplay.setAttribute("width", w)
        scoreDisplay.setAttribute("aria-label", `score: ${str}`)
        scoreText.setAttribute("textLength", w)
        scoreText.textContent = str
    }

    function handleMove(direction) {
        if (gameOver || busy) return
        const { moves, merged } = move(direction)
        if (moves.length === 0) return // illegal or no-op moves do nothing

        updateScore()
        busy = true
        animateMoves(moves)

        setTimeout(() => {
            const spawned = generate()
            addColours()
            merged.forEach(popSquare)
            if (spawned !== -1) popSquare(spawned)
            busy = false
            checkForWin()
            checkForGameOver()
        }, SLIDE_MS)
    }

    // assign functions to keys
    function control(e) {
        const directions = {
            ArrowLeft: "left",
            ArrowRight: "right",
            ArrowUp: "up",
            ArrowDown: "down"
        }
        const direction = directions[e.key]
        if (!direction) return
        e.preventDefault() // stop the page from scrolling
        handleMove(direction)
    }
    document.addEventListener("keydown", control)

    // check for the number 2048 in the squares to win
    function checkForWin() {
        if (gameOver) return
        for (let i = 0; i < squares.length; i++) {
            if (getValue(i) === 2048) {
                resultDisplay.innerHTML = "You WIN!"
                endGame()
                return
            }
        }
    }

    // lose only if there are no empty squares AND no adjacent equal tiles
    function checkForGameOver() {
        if (gameOver) return
        for (let i = 0; i < squares.length; i++) {
            if (getValue(i) === 0) return
        }
        for (let r = 0; r < width; r++) {
            for (let c = 0; c < width; c++) {
                const i = r * width + c
                if (c < width - 1 && getValue(i) === getValue(i + 1)) return
                if (r < width - 1 && getValue(i) === getValue(i + width)) return
            }
        }
        resultDisplay.innerHTML = "You LOSE!"
        endGame()
    }

    function endGame() {
        gameOver = true
        document.removeEventListener("keydown", control)
    }

    // paint every square from the board state
    function addColours() {
        for (let i = 0; i < squares.length; i++) {
            squares[i].style.backgroundImage = imageFor(getValue(i))
        }
    }

    createBoard()
})