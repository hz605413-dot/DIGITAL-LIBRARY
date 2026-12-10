package com.library;
import jakarta.persistence.*;
import java.time.LocalDateTime;
@Entity @Table(name="bookmarks", uniqueConstraints=@UniqueConstraint(columnNames={"readerKey","book_id"}))
public class Bookmark {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @Column(nullable=false) public String readerKey;
 @ManyToOne(optional=false) public Book book;
 public Integer pageNumber=1;
 public String note;
 public LocalDateTime savedAt=LocalDateTime.now();
 public Bookmark(){}
}
