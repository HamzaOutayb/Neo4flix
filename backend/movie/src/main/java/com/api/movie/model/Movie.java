package com.api.movie.model;

import java.util.HashSet;
import java.util.Set;

import lombok.Getter;
import lombok.Setter;

import org.springframework.data.neo4j.core.schema.GeneratedValue;
import org.springframework.data.neo4j.core.schema.Id;
import org.springframework.data.neo4j.core.schema.Node;
import org.springframework.data.neo4j.core.schema.Relationship;

@Node("Movie")
@Getter
@Setter
public class Movie {

	@Id
	@GeneratedValue
	private Long id;
	private String title;
	private String year;
	private String rated;
	private String released;
	private String runtime;
	private String director;
	private String writer;
	private String actors;
	private String plot;
	private String language;
	private String country;
	private String awards;
	private String poster;
	private String metascore;
	private String imdbRating;
	private String imdbVotes;
	private String imdbId;
	private String type;

	@Relationship(type = "IN_GENRE")
	private Set<Genre> genres = new HashSet<>();

	public Movie() {
	}

	public Movie(String title, String year, String rated, String released, String runtime,
			String director, String writer, String actors, String plot, String language,
			String country, String awards, String poster, String metascore, String imdbRating,
			String imdbVotes, String imdbId, String type) {
		this.title = title;
		this.year = year;
		this.rated = rated;
		this.released = released;
		this.runtime = runtime;
		this.director = director;
		this.writer = writer;
		this.actors = actors;
		this.plot = plot;
		this.language = language;
		this.country = country;
		this.awards = awards;
		this.poster = poster;
		this.metascore = metascore;
		this.imdbRating = imdbRating;
		this.imdbVotes = imdbVotes;
		this.imdbId = imdbId;
		this.type = type;
	}

	public Set<Genre> getGenres() {
		return genres;
	}

	public void setGenres(Set<Genre> genres) {
		this.genres = genres;
	}
}
