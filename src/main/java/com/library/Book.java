package com.library;
import jakarta.persistence.*;
@Entity @Table(name="books")
public class Book {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @Column(nullable=false) public String title;
 public String author;
 @Column(unique=true) public String isbn;
 public String category;
 @Column(length=2000) public String description;
 @Column(columnDefinition="TEXT") public String content;
 public Integer totalCopies=1;
 public Integer availableCopies=1;
 public String coverImage;
 public Book(){}
}
