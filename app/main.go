package main

import (
	"context"
	"fmt"
)

func main() {
	ctx := context.TODO()
	data, _ := loadGraph(ctx)
	fmt.Println(data)
}
