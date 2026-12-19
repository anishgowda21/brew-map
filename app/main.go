package main

import (
	"context"
	"fmt"
)

func main() {
	args := [3]string{"info", "--json=v2", "--installed"}
	data, _ := runBrew(context.TODO(), args[:])
	fmt.Println(data)
}
