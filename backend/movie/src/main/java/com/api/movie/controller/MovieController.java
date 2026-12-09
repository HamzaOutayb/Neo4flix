package com.api.movie.controller;

import java.net.URI;
import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.api.movie.dto.MovieRequest;
import com.api.movie.dto.MovieResponse;
import com.api.movie.service.MovieService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/movies")
public class MovieController {

	private final MovieService movieService;

	public MovieController(MovieService movieService) {
		this.movieService = movieService;
	}

	@GetMapping
	public List<MovieResponse> findAll() {
		return movieService.findAll();
	}

	@GetMapping("/{id}")
	public MovieResponse findById(@PathVariable Long id) {
		return movieService.findById(id);
	}

	@PostMapping
	public ResponseEntity<MovieResponse> create(@Valid @RequestBody MovieRequest request) {
		MovieResponse created = movieService.create(request);
		return ResponseEntity.created(URI.create("/api/v1/movies/" + created.id())).body(created);
	}

	@PutMapping("/{id}")
	public MovieResponse update(@PathVariable Long id, @Valid @RequestBody MovieRequest request) {
		return movieService.update(id, request);
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Long id) {
		movieService.delete(id);
		return ResponseEntity.noContent().build();
	}
}
