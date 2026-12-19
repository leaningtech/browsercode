// A todo list served on port 8080, which the preview shows. The list lives
// in memory, so it starts empty each time the server does.
package main

import (
	_ "embed"
	"html/template"
	"log"
	"net/http"
	"strconv"
	"sync"
)

type Todo struct {
	ID   int
	Text string
	Done bool
}

var (
	mu     sync.Mutex
	todos  []Todo
	nextID = 1
)

//go:embed todos.html
var todosHTML string

var page = template.Must(template.New("todos").Parse(todosHTML))

func main() {
	http.HandleFunc("GET /{$}", func(w http.ResponseWriter, r *http.Request) {
		mu.Lock()
		defer mu.Unlock()
		page.Execute(w, todos)
	})
	http.HandleFunc("POST /add", func(w http.ResponseWriter, r *http.Request) {
		mu.Lock()
		todos = append(todos, Todo{ID: nextID, Text: r.FormValue("text")})
		nextID++
		mu.Unlock()
		http.Redirect(w, r, "/", http.StatusSeeOther)
	})
	http.HandleFunc("POST /toggle/{id}", func(w http.ResponseWriter, r *http.Request) {
		update(r, func(i int) { todos[i].Done = !todos[i].Done })
		http.Redirect(w, r, "/", http.StatusSeeOther)
	})
	http.HandleFunc("POST /delete/{id}", func(w http.ResponseWriter, r *http.Request) {
		update(r, func(i int) { todos = append(todos[:i], todos[i+1:]...) })
		http.Redirect(w, r, "/", http.StatusSeeOther)
	})

	log.Println("listening on :8080")
	log.Fatal(http.ListenAndServe(":8080", nil))
}

// update applies change to the todo the request's {id} names, if there is one.
func update(r *http.Request, change func(i int)) {
	id, _ := strconv.Atoi(r.PathValue("id"))
	mu.Lock()
	defer mu.Unlock()
	for i, t := range todos {
		if t.ID == id {
			change(i)
			return
		}
	}
}
