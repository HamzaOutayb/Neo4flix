package com.api.movie.importer;

import java.io.IOException;
import java.io.InputStream;
import java.util.HashSet;
import java.util.Set;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.api.movie.model.Genre;
import com.api.movie.model.Movie;
import com.api.movie.repository.GenreRepository;
import com.api.movie.repository.MovieRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

@Component
public class MovieJsonImporter implements ApplicationRunner {

	private static final Logger logger = LoggerFactory.getLogger(MovieJsonImporter.class);
	private static final String MOVIES_RESOURCE = "data/movies.json";

	private final MovieRepository movieRepository;
	private final GenreRepository genreRepository;
	private final ObjectMapper objectMapper;

	public MovieJsonImporter(MovieRepository movieRepository, GenreRepository genreRepository,
			ObjectMapper objectMapper) {
		this.movieRepository = movieRepository;
		this.genreRepository = genreRepository;
		this.objectMapper = objectMapper;
	}

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		if (movieRepository.count() > 0) {
			logger.info("Neo4j already contains movies; skipping JSON import.");
			return;
		}

		JsonNode root;
		try (InputStream input = new ClassPathResource(MOVIES_RESOURCE).getInputStream()) {
			root = objectMapper.readTree(input);
		} catch (IOException exception) {
			logger.warn("Could not read {} from the classpath; skipping movie import: {}",
					MOVIES_RESOURCE, exception.getMessage());
			return;
		}

		JsonNode movies = root == null ? null : root.path("movies");
		if (movies == null || !movies.isArray()) {
			logger.warn("{} is invalid: expected a top-level movies array; skipping import.",
					MOVIES_RESOURCE);
			return;
		}

		int imported = 0;
		for (JsonNode record : movies) {
			String title = value(record, "Title");
			String imdbId = value(record, "imdbID");
			if (title == null || imdbId == null || !"True".equals(value(record, "Response"))
					|| !"movie".equalsIgnoreCase(value(record, "Type"))) {
				continue;
			}

			Movie movie = new Movie(title, value(record, "Year"), value(record, "Rated"),
					value(record, "Released"), value(record, "Runtime"), value(record, "Director"),
					value(record, "Writer"), value(record, "Actors"), value(record, "Plot"),
					value(record, "Language"), value(record, "Country"), value(record, "Awards"),
					value(record, "Poster"), value(record, "Metascore"), value(record, "imdbRating"),
					value(record, "imdbVotes"), imdbId, value(record, "Type"));
			movie.setGenres(resolveGenres(value(record, "Genre")));
			movieRepository.save(movie);
			imported++;
		}
		logger.info("Imported {} movies from {} into Neo4j.", imported, MOVIES_RESOURCE);
	}

	private Set<Genre> resolveGenres(String genreNames) {
		Set<Genre> genres = new HashSet<>();
		if (genreNames == null) {
			return genres;
		}
		for (String name : genreNames.split(",")) {
			String normalizedName = name.trim();
			if (!normalizedName.isEmpty()) {
				genres.add(genreRepository.findByNameIgnoreCase(normalizedName)
						.orElseGet(() -> genreRepository.save(new Genre(normalizedName))));
			}
		}
		return genres;
	}

	private String value(JsonNode record, String fieldName) {
		JsonNode field = record.path(fieldName);
		if (!field.isTextual()) {
			return null;
		}
		String text = field.asText().trim();
		return text.isEmpty() || "N/A".equalsIgnoreCase(text) ? null : text;
	}
}
