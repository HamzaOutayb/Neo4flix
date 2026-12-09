package com.api.gateway.security;

import java.io.IOException;
import java.util.Collections;
import java.util.Enumeration;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;

final class IdentityHeadersFilter extends OncePerRequestFilter {

	private static final String ID_HEADER = "id";
	private static final String ROLE_HEADER = "role";
	private static final Set<String> IDENTITY_HEADERS = Set.of(ID_HEADER, ROLE_HEADER);

	@Override
	protected void doFilterInternal(
			HttpServletRequest request,
			HttpServletResponse response,
			FilterChain filterChain) throws ServletException, IOException {
		Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
		String id = null;
		String role = null;
		if (authentication instanceof JwtAuthenticationToken jwtAuthentication) {
			Object idClaim = jwtAuthentication.getToken().getClaims().get(ID_HEADER);
			Object roleClaim = jwtAuthentication.getToken().getClaims().get(ROLE_HEADER);
			id = idClaim.toString();
			role = roleClaim.toString();
		}
		filterChain.doFilter(new IdentityHeadersRequest(request, id, role), response);
	}

	private static final class IdentityHeadersRequest extends HttpServletRequestWrapper {

		private final String id;
		private final String role;

		private IdentityHeadersRequest(HttpServletRequest request, String id, String role) {
			super(request);
			this.id = id;
			this.role = role;
		}

		@Override
		public String getHeader(String name) {
			if (ID_HEADER.equalsIgnoreCase(name)) {
				return id;
			}
			if (ROLE_HEADER.equalsIgnoreCase(name)) {
				return role;
			}
			return super.getHeader(name);
		}

		@Override
		public Enumeration<String> getHeaders(String name) {
			if (ID_HEADER.equalsIgnoreCase(name)) {
				return headers(id);
			}
			if (ROLE_HEADER.equalsIgnoreCase(name)) {
				return headers(role);
			}
			return super.getHeaders(name);
		}

		@Override
		public Enumeration<String> getHeaderNames() {
			Set<String> names = new LinkedHashSet<>();
			Enumeration<String> originalNames = super.getHeaderNames();
			while (originalNames.hasMoreElements()) {
				String name = originalNames.nextElement();
				if (!IDENTITY_HEADERS.contains(name.toLowerCase(java.util.Locale.ROOT))) {
					names.add(name);
				}
			}
			if (id != null) {
				names.add(ID_HEADER);
			}
			if (role != null) {
				names.add(ROLE_HEADER);
			}
			return Collections.enumeration(names);
		}

		private static Enumeration<String> headers(String value) {
			return value == null ? Collections.emptyEnumeration() : Collections.enumeration(List.of(value));
		}
	}
}
