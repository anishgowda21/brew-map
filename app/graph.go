package main

import (
	"context"
	"encoding/json"
	"fmt"
)

func buildGraph(ctx context.Context) (Info, error) {

	args := [3]string{"info", "--json=v2", "--installed"}
	data, err := runBrew(ctx, args[:])
	if err != nil {
		return Info{}, err
	}
	var info Info
	if err := json.Unmarshal([]byte(data), &info); err != nil {
		return Info{}, fmt.Errorf("parse brew output: %w", err)
	}

	return info, nil
}
