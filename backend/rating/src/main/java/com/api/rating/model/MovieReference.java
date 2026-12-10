package com.api.rating.model;

import org.springframework.data.neo4j.core.schema.GeneratedValue;
import org.springframework.data.neo4j.core.schema.Id;
import org.springframework.data.neo4j.core.schema.Node;

@Node("Movie")
public class MovieReference {

	@Id
	@GeneratedValue
	private Long id;

	public MovieReference() {
	}

	public MovieReference(Long id) {
		this.id = id;
	}

	public Long getId() {
		return id;
	}
}
