package com.securedocs.config;

import com.securedocs.model.Document;
import com.securedocs.model.Role;
import com.securedocs.model.User;
import com.securedocs.repository.DocumentRepository;
import com.securedocs.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final DocumentRepository documentRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(UserRepository userRepository, DocumentRepository documentRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.documentRepository = documentRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() > 0) {
            return;
        }

        User alice = createUser("alice", "Password123!", "alice@example.test", Role.USER);
        User bob = createUser("bob", "Password123!", "bob@example.test", Role.USER);
        User admin = createUser("admin", "Admin123!", "admin@example.test", Role.ADMIN);

        createDocument("Contrat de confidentialité", "Accord de non-divulgation fictif signé avec la société ACME.", alice);
        createDocument("Notes RH", "Notes internes fictives sur le recrutement.", alice);
        createDocument("Rapport financier Q4", "Chiffres fictifs du quatrième trimestre.", bob);
        createDocument("Politique de sécurité", "Politique interne fictive de sécurité de l'information.", admin);
    }

    private User createUser(String username, String rawPassword, String email, Role role) {
        User user = new User();
        user.setUsername(username);
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setEmail(email);
        user.setRole(role);
        return userRepository.save(user);
    }

    private void createDocument(String title, String content, User owner) {
        Document document = new Document();
        document.setTitle(title);
        document.setContent(content);
        document.setOwner(owner);
        documentRepository.save(document);
    }
}
