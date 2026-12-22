package main

import "fmt"

func greet(name string) string {
	return "Hello, " + name + "!"
}

func main() {
	for _, name := range []string{"World", "Gopher", "Browser"} {
		fmt.Println(greet(name))
	}
}
