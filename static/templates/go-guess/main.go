package main

import (
	"bufio"
	"fmt"
	"math/rand/v2"
	"os"
	"strconv"
	"strings"
)

func main() {
	secret := rand.IntN(100) + 1
	in := bufio.NewReader(os.Stdin)
	fmt.Println("I'm thinking of a number between 1 and 100.")

	guesses := 0
	for {
		fmt.Print("Your guess: ")
		// Ctrl+D in the Output tab ends the input.
		line, err := in.ReadString('\n')
		if err != nil {
			fmt.Printf("\nGiving up? The number was %d.\n", secret)
			return
		}
		line = strings.TrimSpace(line)
		guess, err := strconv.Atoi(line)
		if err != nil {
			fmt.Printf("%q isn't a whole number.\n", line)
			continue
		}

		guesses++
		switch {
		case guess < secret:
			fmt.Println("Too low.")
		case guess > secret:
			fmt.Println("Too high.")
		default:
			fmt.Printf("Got it! Guesses: %d\n", guesses)
			return
		}
	}
}
