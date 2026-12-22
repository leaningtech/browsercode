package main

import (
	_ "embed"
	"encoding/json"
	"log"
	"net/http"
	"sync"
)

type Message struct {
	Name string `json:"name"`
	Text string `json:"text"`
}

var (
	mu       sync.Mutex
	messages = []Message{{Name: "Gopher", Text: "Hello from Go!"}}
)

//go:embed index.html
var page []byte

func main() {
	http.HandleFunc("GET /{$}", func(w http.ResponseWriter, r *http.Request) {
		w.Write(page)
	})
	http.HandleFunc("GET /api/messages", func(w http.ResponseWriter, r *http.Request) {
		mu.Lock()
		defer mu.Unlock()
		writeJSON(w, http.StatusOK, messages)
	})
	http.HandleFunc("POST /api/messages", func(w http.ResponseWriter, r *http.Request) {
		var m Message
		if err := json.NewDecoder(r.Body).Decode(&m); err != nil {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid JSON"})
			return
		}
		if m.Name == "" || m.Text == "" {
			writeJSON(w, http.StatusBadRequest, map[string]string{"error": "name and text are required"})
			return
		}
		mu.Lock()
		messages = append(messages, m)
		mu.Unlock()
		writeJSON(w, http.StatusCreated, m)
	})

	log.Println("listening on :8080")
	log.Fatal(http.ListenAndServe(":8080", nil))
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}
