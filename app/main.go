package main

import (
	"context"
	"fmt"
)

func main() {
	ctx := context.TODO()
	data, _ := buildGraph(ctx)
	fmt.Println(data)
}
