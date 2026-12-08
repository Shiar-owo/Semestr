package com.semestr.backend;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.noClasses;

import com.tngtech.archunit.core.domain.JavaClasses;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import com.tngtech.archunit.core.importer.ImportOption;
import jakarta.persistence.Entity;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

class HexagonalArchitectureTests {

    private static JavaClasses importedClasses;

    @BeforeAll
    static void importProductionClasses() {
        importedClasses = new ClassFileImporter()
                .withImportOption(ImportOption.Predefined.DO_NOT_INCLUDE_TESTS)
                .importPackages("com.semestr.backend");
    }

    @Test
    void domainLayerShouldRemainPureJavaWithoutFrameworkDependencies() {
        noClasses()
                .that().resideInAPackage("..domain..")
                .should().dependOnClassesThat().resideInAnyPackage(
                        "org.springframework..",
                        "jakarta.persistence..",
                        "jakarta.servlet..",
                        "tools.jackson..",
                        "com.fasterxml.jackson..",
                        "..application..",
                        "..infrastructure.."
                )
                .allowEmptyShould(true)
                .check(importedClasses);
    }

    @Test
    void applicationLayerShouldNotDependOnInfrastructureAdapters() {
        noClasses()
                .that().resideInAPackage("..application..")
                .should().dependOnClassesThat().resideInAnyPackage(
                        "..infrastructure..",
                        "jakarta.persistence..",
                        "jakarta.servlet.."
                )
                .allowEmptyShould(true)
                .check(importedClasses);
    }

    @Test
    void moduleApiContractsShouldNotLeakInfrastructureOrPersistence() {
        noClasses()
                .that().resideInAPackage("..api..")
                .should().dependOnClassesThat().resideInAnyPackage(
                        "..infrastructure..",
                        "..application..",
                        "jakarta.persistence..",
                        "jakarta.servlet.."
                )
                .allowEmptyShould(true)
                .check(importedClasses);
    }

    @Test
    void jpaEntitiesShouldLiveOnlyInPersistenceAdapters() {
        classes()
                .that().areAnnotatedWith(Entity.class)
                .should().resideInAPackage("..infrastructure.adapter.out.persistence..")
                .allowEmptyShould(true)
                .check(importedClasses);
    }
}
