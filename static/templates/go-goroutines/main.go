package main

import (
	"fmt"
	"math/rand/v2"
	"sync"
	"time"
)

const (
	workers = 3
	jobs    = 9
)

func main() {
	queue := make(chan int)
	results := make(chan string)

	// Each worker takes jobs from the queue until it is closed.
	var wg sync.WaitGroup
	for id := range workers {
		wg.Go(func() {
			for n := range queue {
				time.Sleep(time.Duration(200+rand.IntN(600)) * time.Millisecond)
				results <- fmt.Sprintf("worker %d: %d squared is %d", id+1, n, n*n)
			}
		})
	}

	go func() {
		for n := range jobs {
			queue <- n + 1
		}
		close(queue)
		wg.Wait()
		close(results)
	}()

	start := time.Now()
	for line := range results {
		fmt.Println(line)
	}
	fmt.Printf("%d jobs, %d workers, %.1fs\n", jobs, workers, time.Since(start).Seconds())
}
